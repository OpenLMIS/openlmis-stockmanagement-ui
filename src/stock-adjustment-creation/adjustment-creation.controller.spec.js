/*
 * This program is part of the OpenLMIS logistics management information system platform software.
 * Copyright © 2017 VillageReach
 *
 * This program is free software: you can redistribute it and/or modify it under the terms
 * of the GNU Affero General Public License as published by the Free Software Foundation, either
 * version 3 of the License, or (at your option) any later version.
 *  
 * This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY;
 * without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. 
 * See the GNU Affero General Public License for more details. You should have received a copy of
 * the GNU Affero General Public License along with this program. If not, see
 * http://www.gnu.org/licenses.  For additional information contact info@OpenLMIS.org. 
 */

describe('StockAdjustmentCreationController', function() {

    var vm, q, rootScope, state, stateParams, facility, program, confirmService, VVM_STATUS, messageService, scope,
        stockAdjustmentCreationService, reasons, $controller, ADJUSTMENT_TYPE, ProgramDataBuilder, FacilityDataBuilder,
        ReasonDataBuilder, OrderableGroupDataBuilder, OrderableDataBuilder, alertService, notificationService,
        orderableGroups, LotDataBuilder, UNPACK_REASONS, LotResource, adjustmentScanService, $timeout;

    beforeEach(function() {

        module('referencedata-lot');
        module('openlmis-quantity-unit-toggle');
        module('stock-adjustment-creation', function($provide) {
            var stockEventRepositoryMock = jasmine.createSpyObj('stockEventRepository', ['create']);
            $provide.factory('StockEventRepository', function() {
                return function() {
                    return stockEventRepositoryMock;
                };
            });
            $provide.value('featureFlagService', {
                set: function() {},
                get: function() {}
            });
        });

        inject(function($injector) {
            q = $injector.get('$q');
            $timeout = $injector.get('$timeout');
            rootScope = $injector.get('$rootScope');
            stateParams = $injector.get('$stateParams');
            $controller = $injector.get('$controller');
            VVM_STATUS = $injector.get('VVM_STATUS');
            ADJUSTMENT_TYPE = $injector.get('ADJUSTMENT_TYPE');
            messageService = $injector.get('messageService');
            confirmService = $injector.get('confirmService');
            stockAdjustmentCreationService = $injector.get('stockAdjustmentCreationService');
            ProgramDataBuilder = $injector.get('ProgramDataBuilder');
            FacilityDataBuilder = $injector.get('FacilityDataBuilder');
            ReasonDataBuilder = $injector.get('ReasonDataBuilder');
            OrderableGroupDataBuilder = $injector.get('OrderableGroupDataBuilder');
            OrderableDataBuilder = $injector.get('OrderableDataBuilder');
            alertService = $injector.get('alertService');
            notificationService = $injector.get('notificationService');
            LotDataBuilder = $injector.get('LotDataBuilder');
            UNPACK_REASONS = $injector.get('UNPACK_REASONS');
            LotResource = $injector.get('LotResource');
            adjustmentScanService = $injector.get('adjustmentScanService');
            this.OrderableDataBuilder = $injector.get('OrderableDataBuilder');
            this.OrderableChildrenDataBuilder = $injector.get('OrderableChildrenDataBuilder');
            this.offlineService = $injector.get('offlineService');
            this.editLotModalService = $injector.get('editLotModalService');
            this.quantityUnitCalculateService = $injector.get('quantityUnitCalculateService');
            this.signatureModalService = $injector.get('signatureModalService');
            spyOn(this.editLotModalService, 'show');
            spyOn(this.signatureModalService, 'show').andReturn(q.resolve({
                signature: 'Test Signature'
            }));

            state = jasmine.createSpyObj('$state', ['go']);
            state.current = {
                name: '/a/b'
            };
            state.params = {
                page: 0
            };

            program = new ProgramDataBuilder().build();
            facility = new FacilityDataBuilder().build();

            orderableGroups = [
                new OrderableGroupDataBuilder().build()
            ];
            reasons = [new ReasonDataBuilder().build()];

            this.kitConstituents = [
                new this.OrderableChildrenDataBuilder().withId('child_product_1_id')
                    .withQuantity(30)
                    .buildJson()
            ];

            this.kitOrderable = new this.OrderableDataBuilder().withId('kit_product_id')
                .withChildren(this.kitConstituents)
                .buildJson();

            this.orderableGroup = new OrderableGroupDataBuilder()
                .withOrderable(new OrderableDataBuilder().withExtraData({
                    useVVM: 'true'
                })
                    .build())
                .build();

            scope = rootScope.$new();
            scope.productForm = jasmine.createSpyObj('productForm', ['$setUntouched', '$setPristine']);

            vm = initController(orderableGroups);
        });
    });

    describe('onInit', function() {
        it('should init page properly', function() {
            expect(stateParams.page).toEqual(0);
        });

        it('should expose the free-text max length', function() {
            expect(vm.freeTextMaxLength).toBe(255);
        });

        it('should set showVVMStatusColumn to true if any orderable use vvm', function() {

            vm = initController([this.orderableGroup]);

            expect(vm.showVVMStatusColumn).toBe(true);
        });

        it('should set showVVMStatusColumn to false if no orderable use vvm', function() {
            var orderableGroup = new OrderableGroupDataBuilder()
                .withOrderable(new OrderableDataBuilder().withExtraData({
                    useVVM: 'false'
                })
                    .build())
                .build();

            vm = initController([orderableGroup]);

            expect(vm.showVVMStatusColumn).toBe(false);
        });
    });

    describe('validate', function() {

        it('line item quantity is valid given positive integer', function() {
            var lineItem = {
                id: '1',
                quantity: 1,
                orderable: {
                    netContent: 50
                },
                $errors: {}
            };
            vm.quantityUnit = 'DOSES';
            vm.validateQuantity(lineItem);

            expect(lineItem.$errors.quantityInvalid).toBeFalsy();
        });

        it('line item quantity is invalid given 0', function() {
            var lineItem = {
                id: '1',
                quantity: 0,
                orderable: {
                    netContent: 50
                },
                $errors: {}
            };
            vm.quantityUnit = 'DOSES';
            vm.validateQuantity(lineItem);

            expect(lineItem.$errors.quantityInvalid).toEqual('stockAdjustmentCreation.positiveInteger');
        });

        it('line item quantity is invalid given undefined', function() {
            var lineItem = {
                id: '1',
                quantity: undefined,
                orderable: {
                    netContent: 50
                },
                $errors: {}
            };
            vm.quantityUnit = 'DOSES';
            vm.validateQuantity(lineItem);

            expect(lineItem.$errors.quantityInvalid).toEqual('openlmisForm.required');
        });

        it('line item quantity is invalid when is greater than stock on hand and reason type is DEBIT', function() {
            var lineItem = {
                id: '1',
                quantity: 6,
                $previewSOH: 5,
                orderable: {
                    netContent: 50
                },
                reason: {
                    reasonType: 'DEBIT'
                },
                $errors: {}
            };
            vm.quantityUnit = 'DOSES';
            vm.validateQuantity(lineItem);

            expect(lineItem.$errors.quantityInvalid).toEqual('stockAdjustmentCreation.quantityGreaterThanStockOnHand');
        });

        it('line item quantity is invalid given -1', function() {
            var lineItem = {
                id: '1',
                quantity: -1,
                orderable: {
                    netContent: 50
                },
                $errors: {}
            };
            vm.quantityUnit = 'DOSES';
            vm.validateQuantity(lineItem);

            expect(lineItem.$errors.quantityInvalid).toEqual('stockAdjustmentCreation.positiveInteger');
        });

        describe('in packs', function() {

            beforeEach(function() {
                vm.quantityUnit = 'PACKS';
            });

            it('should require a quantity when nothing was entered, and leave the inputs empty', function() {
                var lineItem = {
                    orderable: {
                        netContent: 10
                    },
                    $errors: {}
                };

                vm.validateQuantity(lineItem);

                expect(lineItem.$errors.quantityInvalid).toEqual('openlmisForm.required');
                expect(lineItem.quantityInPacks).toBeUndefined();
                expect(lineItem.quantity).toBeUndefined();
            });

            it('should require a quantity when only the fixed doses remainder of a pack size of 1 is set', function() {
                var lineItem = {
                    quantityRemainderInDoses: 0,
                    orderable: {
                        netContent: 1
                    },
                    $errors: {}
                };

                vm.validateQuantity(lineItem);

                expect(lineItem.$errors.quantityInvalid).toEqual('openlmisForm.required');
                expect(lineItem.quantityInPacks).toBeUndefined();
                expect(lineItem.quantity).toBeUndefined();
            });

            it('should still reject zero packs typed in', function() {
                var lineItem = {
                    quantityInPacks: 0,
                    quantityRemainderInDoses: 0,
                    orderable: {
                        netContent: 10
                    },
                    $errors: {}
                };

                vm.validateQuantity(lineItem);

                expect(lineItem.$errors.quantityInvalid).toEqual('stockAdjustmentCreation.positiveInteger');
            });

            it('should count the packs entered', function() {
                var lineItem = {
                    quantityInPacks: 2,
                    orderable: {
                        netContent: 10
                    },
                    $errors: {}
                };

                vm.validateQuantity(lineItem);

                expect(lineItem.quantity).toEqual(20);
                expect(lineItem.$errors.quantityInvalid).toBe(false);
            });

        });
    });

    it('should reorder all added items when quantity validation failed', function() {
        var date1 = new Date(2017, 3, 20);
        var lineItem1 = {
            reason: {
                id: '123',
                reasonType: 'DEBIT'
            },
            orderable: {
                productCode: 'C100',
                netContent: 5
            },
            occurredDate: date1,
            $errors: {}
        };

        var lineItem2 = {
            reason: {
                id: '123',
                reasonType: 'DEBIT'
            },
            orderable: {
                productCode: 'C150',
                netContent: 5
            },
            occurredDate: date1,
            $errors: {}
        };

        var date2 = new Date(2017, 3, 25);
        var lineItem3 = {
            reason: {
                id: '123',
                reasonType: 'DEBIT'
            },
            orderable: {
                productCode: 'C100',
                netContent: 5
            },
            occurredDate: date2,
            $errors: {
                quantityInvalid: 'stockAdjustmentCreation.sohCanNotBeNegative'
            }
        };

        var lineItem4 = {
            reason: {
                id: '123',
                reasonType: 'DEBIT'
            },
            orderable: {
                productCode: 'C120',
                netContent: 20
            },
            occurredDate: date2,
            $errors: {
                quantityInvalid: 'stockAdjustmentCreation.sohCanNotBeNegative'
            }
        };

        vm.addedLineItems = [lineItem1, lineItem2, lineItem3, lineItem4];

        vm.submit();

        var expectItems = [lineItem3, lineItem1, lineItem4, lineItem2];

        expect(vm.displayItems).toEqual(expectItems);
    });

    it('should remove all line items', function() {
        var lineItem1 = {
            id: '1',
            quantity: 0
        };
        var lineItem2 = {
            id: '2',
            quantity: 1
        };
        vm.addedLineItems = [lineItem1, lineItem2];
        vm.displayItems = [lineItem1];
        vm.keyword = '1';
        spyOn(confirmService, 'confirmDestroy');
        var deferred = q.defer();
        deferred.resolve();
        confirmService.confirmDestroy.andReturn(deferred.promise);

        vm.removeDisplayItems();
        rootScope.$apply();

        expect(confirmService.confirmDestroy).toHaveBeenCalledWith('stockAdjustmentCreation.clearAll',
            'stockAdjustmentCreation.clear');

        expect(vm.addedLineItems).toEqual([lineItem2]);
        expect(vm.displayItems).toEqual([]);
    });

    it('should remove one line item from added line items', function() {
        var lineItem1 = {
            id: '1',
            quantity: 0
        };
        var lineItem2 = {
            id: '2',
            quantity: 1
        };
        vm.addedLineItems = [lineItem1, lineItem2];

        vm.remove(lineItem1);

        expect(vm.addedLineItems).toEqual([lineItem2]);
    });

    describe('validateDate', function() {

        it('should set occurredDateInvalid when occurred date is undefined', function() {
            var lineItem = {
                occurredDate: undefined,
                $errors: {}
            };

            vm.validateDate(lineItem);

            expect(lineItem.$errors.occurredDateInvalid).toBe(true);
        });

        it('should set occurredDateInvalid when occurred date is null', function() {
            var lineItem = {
                occurredDate: null,
                $errors: {}
            };

            vm.validateDate(lineItem);

            expect(lineItem.$errors.occurredDateInvalid).toBe(true);
        });

        it('should set occurredDateInvalid when occurred date was cleared', function() {
            var lineItem = {
                occurredDate: '',
                $errors: {}
            };

            vm.validateDate(lineItem);

            expect(lineItem.$errors.occurredDateInvalid).toBe(true);
        });

        it('should not set occurredDateInvalid when occurred date is present', function() {
            var lineItem = {
                occurredDate: '2017-01-01',
                $errors: {}
            };

            vm.validateDate(lineItem);

            expect(lineItem.$errors.occurredDateInvalid).toBe(false);
        });

    });

    describe('validateLineItem', function() {

        beforeEach(function() {
            this.emptyLineItem = {
                orderable: {
                    netContent: 1
                },
                $errors: {}
            };
        });

        it('should mark every empty required field of an adjustment', function() {
            vm.quantityUnit = 'DOSES';

            vm.validateLineItem(this.emptyLineItem);

            expect(this.emptyLineItem.$errors).toEqual({
                quantityInvalid: 'openlmisForm.required',
                occurredDateInvalid: true,
                reasonInvalid: true
            });
        });

        it('should mark every empty required field of an issue', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ISSUE);
            vm.quantityUnit = 'DOSES';

            vm.validateLineItem(this.emptyLineItem);

            expect(this.emptyLineItem.$errors).toEqual({
                quantityInvalid: 'openlmisForm.required',
                occurredDateInvalid: true,
                assignmentInvalid: true
            });
        });

        it('should clear the errors of a line item that has been filled in', function() {
            var lineItem = {
                quantity: 5,
                occurredDate: '2017-01-01',
                reason: reasons[0],
                $previewSOH: 10,
                orderable: {
                    netContent: 1
                },
                $errors: {
                    quantityInvalid: 'openlmisForm.required',
                    occurredDateInvalid: true,
                    reasonInvalid: true
                }
            };
            vm.quantityUnit = 'DOSES';

            vm.validateLineItem(lineItem);

            expect(lineItem.$errors).toEqual({
                quantityInvalid: false,
                occurredDateInvalid: false,
                reasonInvalid: false
            });
        });

        it('should be run for every added line item on submit', function() {
            var lineItem1 = angular.copy(this.emptyLineItem),
                lineItem2 = angular.copy(this.emptyLineItem);
            vm.addedLineItems = [lineItem1, lineItem2];
            spyOn(vm, 'validateLineItem').andCallThrough();
            spyOn(alertService, 'error');

            vm.submit();

            expect(vm.validateLineItem).toHaveBeenCalledWith(lineItem1);
            expect(vm.validateLineItem).toHaveBeenCalledWith(lineItem2);
            expect(alertService.error).toHaveBeenCalledWith('stockAdjustmentCreation.submitInvalid');
        });

    });

    describe('addProduct', function() {

        beforeEach(function() {
            vm.selectedOrderableGroup = new OrderableGroupDataBuilder()
                .withOrderable(new OrderableDataBuilder().withFullProductName('Implanon')
                    .build())
                .withStockOnHand(2)
                .build();
            vm.addProduct();
        });

        it('should add one line item to addedLineItem array', function() {
            var addedLineItem = vm.addedLineItems[0];

            expect(addedLineItem.stockOnHand).toEqual(2);
            expect(addedLineItem.orderable.fullProductName).toEqual('Implanon');
            expect(typeof(addedLineItem.occurredDate)).toBe('string');
        });

        it('should properly add another line item to addedLineItem array', function() {
            vm.selectedOrderableGroup = new OrderableGroupDataBuilder()
                .withOrderable(new OrderableDataBuilder().withFullProductName('Adsorbentia')
                    .build())
                .withStockOnHand(10)
                .build();
            vm.addProduct();

            var addedLineItem = vm.addedLineItems[0];

            expect(addedLineItem.stockOnHand).toEqual(10);
            expect(addedLineItem.orderable.fullProductName).toEqual('Adsorbentia');
            expect(addedLineItem.occurredDate).toEqual(vm.addedLineItems[1].occurredDate);
        });

        it('should not add a new lot whose code breaks the GS1 rules', function() {
            var addedCount = vm.addedLineItems.length;
            vm.newLot.lotCode = 'QA AB 1';

            vm.addProduct();

            expect(vm.addedLineItems.length).toEqual(addedCount);
            expect(vm.newLot.lotCodeInvalid).toBeDefined();
        });

        it('should show the error once the user leaves a new lot code that breaks the GS1 rules', function() {
            var form = jasmine.createSpyObj('productForm', ['$setSubmitted']);
            vm.newLot.lotCode = 'QA AB 1';

            vm.newLotCodeChanged();

            expect(vm.newLot.lotCodeInvalid).toBeUndefined();

            vm.newLotCodeBlurred(form);
            $timeout.flush();

            expect(vm.newLot.lotCodeInvalid).toBeDefined();
            expect(form.$setSubmitted).toHaveBeenCalled();
        });

        it('should not show an error when the user leaves a valid new lot code', function() {
            var form = jasmine.createSpyObj('productForm', ['$setSubmitted']);
            vm.newLot.lotCode = 'QA-AB-1';

            vm.newLotCodeBlurred(form);
            $timeout.flush();

            expect(vm.newLot.lotCodeInvalid).toBeUndefined();
            expect(form.$setSubmitted).not.toHaveBeenCalled();
        });

        it('should keep the duplicate lot code error when the user leaves a valid new lot code', function() {
            var form = jasmine.createSpyObj('productForm', ['$setSubmitted']);
            vm.newLot.lotCode = 'QA-AB-1';
            vm.newLot.lotCodeInvalid = 'stockEditLotModal.lotCodeInvalid';

            vm.newLotCodeBlurred(form);
            $timeout.flush();

            expect(vm.newLot.lotCodeInvalid).toEqual('stockEditLotModal.lotCodeInvalid');
            expect(form.$setSubmitted).not.toHaveBeenCalled();
        });
    });

    it('should search from added line items', function() {
        var lineItem1 = {
            id: '1',
            quantity: 0
        };
        var lineItem2 = {
            id: '2',
            quantity: 1
        };
        vm.addedLineItems = [lineItem1, lineItem2];

        spyOn(stockAdjustmentCreationService, 'search');
        stockAdjustmentCreationService.search.andReturn([lineItem1]);
        var params = {
            page: 0,
            program: program,
            facility: facility,
            reasons: reasons,
            orderableGroups: orderableGroups,
            addedLineItems: [lineItem1, lineItem2],
            displayItems: [lineItem1],
            keyword: undefined
        };

        vm.search();

        expect(vm.displayItems).toEqual([lineItem1]);
        expect(state.go).toHaveBeenCalledWith('/a/b', params, {
            reload: true,
            notify: false
        });
    });

    describe('getStatusDisplay', function() {
        it('should expose getStatusDisplay method', function() {
            expect(angular.isFunction(vm.getStatusDisplay)).toBe(true);
        });

        it('should call messageService', function() {
            spyOn(messageService, 'get').andReturn(true);
            vm.getStatusDisplay(VVM_STATUS.STAGE_1);

            expect(messageService.get).toHaveBeenCalled();
        });
    });

    describe('submit', function() {

        beforeEach(function() {
            spyOn(alertService, 'error');
            spyOn(confirmService, 'confirm');
            spyOn(notificationService, 'success');
            spyOn(notificationService, 'offline');
            spyOn(this.offlineService, 'isOffline').andReturn(false);
            confirmService.confirm.andReturn(q.resolve());
        });

        it('should not show success message after success if offline', function() {
            this.offlineService.isOffline.andReturn(true);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments');
            stockAdjustmentCreationService.submitAdjustments.andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(notificationService.success).not.toHaveBeenCalledWith('stockAdjustmentCreation.submitted');
        });

        it('should redirect with proper state params after success', function() {
            spyOn(stockAdjustmentCreationService, 'submitAdjustments');
            stockAdjustmentCreationService.submitAdjustments.andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries', {
                facility: facility.id,
                program: program.id,
                includeInactive: false,
                page: 0,
                size: 10
            });

            expect(notificationService.success).toHaveBeenCalledWith('stockAdjustmentCreation.submitted');
            expect(alertService.error).not.toHaveBeenCalled();
        });

        it('should not redirect after error', function() {
            spyOn(stockAdjustmentCreationService, 'submitAdjustments');
            stockAdjustmentCreationService.submitAdjustments
                .andReturn(q.reject({
                    data: {
                        message: 'error occurred'
                    }
                }));

            vm.submit();
            rootScope.$apply();

            expect(state.go).toHaveBeenCalledWith(state.current.name, stateParams, {
                reload: false,
                notify: false
            });

            expect(alertService.error).toHaveBeenCalledWith('error occurred');
            expect(notificationService.success).not.toHaveBeenCalled();
        });

        it('should not submit if new lot code exists in the database', function() {
            spyOn(LotResource.prototype, 'query').andCallFake(function(response) {
                response.numberOfElements = 1;
                return q.resolve(response);
            });
            vm.submit();
            rootScope.$apply();

            expect(state.go).toHaveBeenCalledWith(state.current.name, stateParams, {
                reload: false,
                notify: false
            });

            expect(notificationService.success).not.toHaveBeenCalled();
        });

        it('should generate kit constituent if the state is unpacking', function() {
            spyOn(stockAdjustmentCreationService, 'submitAdjustments');
            stockAdjustmentCreationService.submitAdjustments.andReturn(q.resolve());

            vm = initController([this.orderableGroup], ADJUSTMENT_TYPE.KIT_UNPACK);
            vm.quantityUnit = 'DOSES';
            vm.addedLineItems = [{
                reason: {
                    id: UNPACK_REASONS.KIT_UNPACK_REASON_ID
                },
                orderable: this.kitOrderable,
                occurredDate: new Date(),
                quantity: 2,
                $errors: {}
            }];

            vm.submit();

            rootScope.$apply();

            var unpackingLineItem = stockAdjustmentCreationService.submitAdjustments
                .mostRecentCall.args[2];

            expect(unpackingLineItem.length).toEqual(2);
            expect(unpackingLineItem[1].reason.id).toEqual(UNPACK_REASONS.UNPACKED_FROM_KIT_REASON_ID);
            expect(unpackingLineItem[0].reason.id).toEqual(UNPACK_REASONS.KIT_UNPACK_REASON_ID);
            expect(unpackingLineItem[1].quantity).toEqual(60);
            expect(unpackingLineItem[0].quantity).toEqual(2);
        });

        describe('with a lot that has not been recorded yet', function() {

            beforeEach(function() {
                spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());
                spyOn(LotResource.prototype, 'create').andReturn(q.resolve({
                    id: 'created-lot-id',
                    lotCode: 'NEWLOT1'
                }));

                vm = initController(orderableGroups, ADJUSTMENT_TYPE.RECEIVE);
                vm.quantityUnit = 'DOSES';
                vm.addedLineItems = [{
                    orderable: new OrderableDataBuilder().build(),
                    lot: {
                        lotCode: 'NEWLOT1',
                        expirationDate: new Date(2027, 0, 30)
                    },
                    assignment: {
                        id: 'source-id'
                    },
                    occurredDate: new Date(),
                    quantity: 1,
                    $isNewItem: true,
                    $errors: {}
                }];
            });

            it('should leave a scanned lot for the stock event to create', function() {
                vm.addedLineItems[0].$deferLotCreation = true;

                vm.submit();
                rootScope.$apply();

                expect(LotResource.prototype.create).not.toHaveBeenCalled();
                expect(stockAdjustmentCreationService.submitAdjustments).toHaveBeenCalled();
            });

            it('should still create a lot entered by hand up front', function() {
                vm.submit();
                rootScope.$apply();

                expect(LotResource.prototype.create).toHaveBeenCalled();
            });

            it('should explain the GS1 rule and list the lot the server refused', function() {
                spyOn(messageService, 'get').andCallFake(function(key) {
                    return key;
                });
                LotResource.prototype.create.andReturn(q.reject({
                    status: 400,
                    data: {
                        messageKey: 'referenceData.error.lot.lotCode.invalidFormat',
                        message: 'Lot code contains characters that are not allowed by the GS1 standard'
                    }
                }));

                vm.submit();
                rootScope.$apply();

                expect(alertService.error).toHaveBeenCalledWith(
                    'Lot code contains characters that are not allowed by the GS1 standard',
                    'stockEditLotModal.changeLotCodes'
                );

                expect(messageService.get).toHaveBeenCalledWith('stockEditLotModal.changeLotCodes', {
                    rule: 'stockEditLotModal.lotCodeInvalidFormat',
                    lotCodes: 'NEWLOT1'
                });

                expect(stockAdjustmentCreationService.submitAdjustments).not.toHaveBeenCalled();
            });

            it('should show the server message with the lot it refused for any other reason', function() {
                LotResource.prototype.create.andReturn(q.reject({
                    status: 403,
                    data: {
                        message: 'You do not have permission to create lots'
                    }
                }));

                vm.submit();
                rootScope.$apply();

                expect(alertService.error).toHaveBeenCalledWith(
                    'You do not have permission to create lots', 'NEWLOT1'
                );
            });

            it('should list lots refused for different reasons in one alert', function() {
                spyOn(messageService, 'get').andCallFake(function(key) {
                    return key;
                });
                vm.addedLineItems.push(angular.extend({}, vm.addedLineItems[0], {
                    lot: {
                        lotCode: 'NEW LOT 2',
                        expirationDate: new Date(2027, 0, 30)
                    }
                }));
                LotResource.prototype.create.andCallFake(function(lot) {
                    return q.reject(lot.lotCode === 'NEWLOT1' ? {
                        status: 400,
                        data: {
                            messageKey: 'referenceData.error.lot.lotCode.tooLong',
                            message: 'Lot code must be at most 20 characters long'
                        }
                    } : {
                        status: 400,
                        data: {
                            messageKey: 'referenceData.error.lot.lotCode.invalidFormat',
                            message: 'Lot code contains characters that are not allowed by the GS1 standard'
                        }
                    });
                });

                vm.submit();
                rootScope.$apply();

                expect(alertService.error.callCount).toBe(1);
                expect(alertService.error).toHaveBeenCalledWith(
                    'stockEditLotModal.lotsRefused',
                    'stockEditLotModal.changeLotCodes stockEditLotModal.changeLotCodes'
                );
            });
        });

        it('should redirect with proper state params after success in offline mode', function() {
            this.offlineService.isOffline.andReturn(true);

            spyOn(stockAdjustmentCreationService, 'submitAdjustments');
            stockAdjustmentCreationService.submitAdjustments.andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries', {
                facility: facility.id,
                program: program.id,
                includeInactive: false,
                page: 0,
                size: 10
            });

            expect(notificationService.offline).toHaveBeenCalledWith('stockAdjustmentCreation.submittedOffline');
            expect(notificationService.success).not.toHaveBeenCalled();
            expect(alertService.error).not.toHaveBeenCalled();
        });

        it('should show signature modal for ISSUE', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ISSUE);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(this.signatureModalService.show).toHaveBeenCalled();
        });

        it('should show signature modal for RECEIVE', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.RECEIVE);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(this.signatureModalService.show).toHaveBeenCalled();
        });

        it('should show signature modal for ADJUSTMENT', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ADJUSTMENT);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(this.signatureModalService.show).toHaveBeenCalled();
        });

        it('should not show signature modal for KIT_UNPACK', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.KIT_UNPACK);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(this.signatureModalService.show).not.toHaveBeenCalled();
        });

        it('should pass collected signature to submitAdjustments for ISSUE', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ISSUE);
            this.signatureModalService.show.andReturn(q.resolve({
                signature: 'Test Signature'
            }));
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(stockAdjustmentCreationService.submitAdjustments).toHaveBeenCalledWith(
                program.id, facility.id, jasmine.any(Array), ADJUSTMENT_TYPE.ISSUE, 'Test Signature'
            );
        });

        it('should pass collected signature to submitAdjustments for ADJUSTMENT', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ADJUSTMENT);
            this.signatureModalService.show.andReturn(q.resolve({
                signature: 'Test Signature'
            }));
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(stockAdjustmentCreationService.submitAdjustments).toHaveBeenCalledWith(
                program.id, facility.id, jasmine.any(Array), ADJUSTMENT_TYPE.ADJUSTMENT, 'Test Signature'
            );
        });

        it('should not show confirmation modal for ISSUE', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ISSUE);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(confirmService.confirm).not.toHaveBeenCalled();
            expect(this.signatureModalService.show).toHaveBeenCalled();
        });

        it('should not show confirmation modal for RECEIVE', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.RECEIVE);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(confirmService.confirm).not.toHaveBeenCalled();
            expect(this.signatureModalService.show).toHaveBeenCalled();
        });

        it('should not show confirmation modal for ADJUSTMENT', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ADJUSTMENT);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(confirmService.confirm).not.toHaveBeenCalled();
            expect(this.signatureModalService.show).toHaveBeenCalled();
        });

        it('should show confirmation modal for KIT_UNPACK', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.KIT_UNPACK);
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(confirmService.confirm).toHaveBeenCalled();
            expect(this.signatureModalService.show).not.toHaveBeenCalled();
        });

        it('should not submit if signature modal is dismissed for ISSUE', function() {
            vm = initController(orderableGroups, ADJUSTMENT_TYPE.ISSUE);
            this.signatureModalService.show.andReturn(q.reject());
            spyOn(stockAdjustmentCreationService, 'submitAdjustments').andReturn(q.resolve());

            vm.submit();
            rootScope.$apply();

            expect(stockAdjustmentCreationService.submitAdjustments).not.toHaveBeenCalled();
        });

        describe('print stock event report', function() {

            beforeEach(inject(function($injector) {
                this.$window = $injector.get('$window');
                this.accessTokenFactory = $injector.get('accessTokenFactory');
                this.stockmanagementUrlFactory = $injector.get('stockmanagementUrlFactory');
                this.localStorageService = $injector.get('localStorageService');

                spyOn(this.$window, 'open');
                spyOn(this.accessTokenFactory, 'addAccessToken').andCallFake(function(url) {
                    return url;
                });
                spyOn(this.localStorageService, 'get').andReturn('en');
            }));

            it('should offer printing and open the report for ISSUE', function() {
                vm = initController(orderableGroups, ADJUSTMENT_TYPE.ISSUE);
                spyOn(stockAdjustmentCreationService, 'submitAdjustments')
                    .andReturn(q.resolve('stock-event-id'));

                vm.submit();
                rootScope.$apply();

                expect(confirmService.confirm).toHaveBeenCalledWith(
                    'stockIssueCreation.printModal.label',
                    'stockIssueCreation.printModal.yes',
                    'stockIssueCreation.printModal.no'
                );

                expect(this.$window.open).toHaveBeenCalledWith(
                    this.stockmanagementUrlFactory('/api/stockEvents/stock-event-id/print?lang=en'),
                    '_blank'
                );

                expect(state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries', {
                    facility: facility.id,
                    program: program.id,
                    includeInactive: false,
                    page: 0,
                    size: 10
                });
            });

            it('should still redirect when user declines the print modal for RECEIVE', function() {
                vm = initController(orderableGroups, ADJUSTMENT_TYPE.RECEIVE);
                confirmService.confirm.andCallFake(function(message) {
                    if (message === 'stockReceiveCreation.printModal.label') {
                        return q.reject();
                    }
                    return q.resolve();
                });
                spyOn(stockAdjustmentCreationService, 'submitAdjustments')
                    .andReturn(q.resolve('stock-event-id'));

                vm.submit();
                rootScope.$apply();

                expect(this.$window.open).not.toHaveBeenCalled();
                expect(state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries', {
                    facility: facility.id,
                    program: program.id,
                    includeInactive: false,
                    page: 0,
                    size: 10
                });
            });

            it('should not offer printing for ADJUSTMENT', function() {
                vm = initController(orderableGroups, ADJUSTMENT_TYPE.ADJUSTMENT);
                spyOn(stockAdjustmentCreationService, 'submitAdjustments')
                    .andReturn(q.resolve('stock-event-id'));

                vm.submit();
                rootScope.$apply();

                expect(this.$window.open).not.toHaveBeenCalled();
                expect(state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries', {
                    facility: facility.id,
                    program: program.id,
                    includeInactive: false,
                    page: 0,
                    size: 10
                });
            });

            it('should not offer printing when no stock event id is returned', function() {
                vm = initController(orderableGroups, ADJUSTMENT_TYPE.ISSUE);
                spyOn(stockAdjustmentCreationService, 'submitAdjustments')
                    .andReturn(q.resolve());

                vm.submit();
                rootScope.$apply();

                expect(this.$window.open).not.toHaveBeenCalled();
                expect(state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries', {
                    facility: facility.id,
                    program: program.id,
                    includeInactive: false,
                    page: 0,
                    size: 10
                });
            });
        });
    });

    describe('orderableSelectionChanged', function() {

        it('should unselect lot', function() {
            vm.selectedLot = new LotDataBuilder().build();

            vm.orderableSelectionChanged();

            expect(vm.selectedLot).toBe(null);
        });

        it('should clear form', function() {
            vm.selectedLot = new LotDataBuilder().build();

            vm.orderableSelectionChanged();

            expect(scope.productForm.$setPristine).toHaveBeenCalled();
            expect(scope.productForm.$setUntouched).toHaveBeenCalled();
        });

    });

    describe('lotChanged', function() {

        it('should clear new lot code', function() {
            vm.newLot.lotCode = 'NewLot001';
            vm.lotChanged();

            expect(vm.newLot.lotCode).not.toBeDefined();
        });

        it('should clear new lot expiration date', function() {
            vm.newLot.expirationDate = '2019-08-06';
            vm.lotChanged();

            expect(vm.newLot.expirationDate).not.toBeDefined();
        });

        it('should set canAddNewLot as true', function() {
            vm.selectedLot = new LotDataBuilder()
                .withCode('orderableGroupService.addMissingLot')
                .build();
            vm.lotChanged();

            expect(vm.canAddNewLot).toBeTruthy();
        });

        it('should set canAddNewLot as false', function() {
            vm.selectedLot = new LotDataBuilder().build();
            vm.lotChanged();

            expect(vm.canAddNewLot).toBeFalsy();
        });
    });

    describe('scanning', function() {

        beforeEach(function() {
            this.group = new OrderableGroupDataBuilder()
                .withOrderable(new OrderableDataBuilder().build())
                .build();
            this.lot = this.group[0].lot;
            vm.orderableGroups = [this.group];
        });

        /**
         * The screen hands the scan layer its own rows and callbacks rather than letting it reach into
         * the controller, so the layer stays screen-agnostic.
         */
        it('should offer its own rows and callbacks to the scan layer', function() {
            var strategy;

            spyOn(adjustmentScanService, 'resolve').andReturn(q.resolve());
            vm.onScan({
                gtin: '05890123456786'
            }, {
                id: 'trade-item-id'
            }, ADJUSTMENT_TYPE.RECEIVE);

            strategy = adjustmentScanService.resolve.mostRecentCall.args[3];

            expect(strategy.orderableGroups).toBe(vm.orderableGroups);
            expect(strategy.lineItems).toBe(vm.addedLineItems);
            expect(strategy.onCounted).toBe(vm.validateQuantity);
            expect(angular.isFunction(strategy.addLine)).toBe(true);
        });

        describe('addLine', function() {

            function addLine(group, lot) {
                var strategy;

                spyOn(adjustmentScanService, 'resolve').andReturn(q.resolve());
                vm.onScan({
                    gtin: '05890123456786'
                }, {
                    id: 'trade-item-id'
                }, ADJUSTMENT_TYPE.RECEIVE);
                strategy = adjustmentScanService.resolve.mostRecentCall.args[3];

                return strategy.addLine(group, lot);
            }

            it('should add a line for a batch that already exists', function() {
                var added = addLine(this.group, this.lot);

                expect(added).toBe(vm.addedLineItems[0]);
                expect(added.lot.id).toEqual(this.lot.id);
                expect(added.$deferLotCreation).toBeFalsy();
            });

            /**
             * An unrecorded batch is prefilled into the new lot form the manual add reads, then left
             * for the stock event to create rather than being created up front.
             */
            it('should add an unrecorded batch and leave it for the stock event', function() {
                var added = addLine(this.group, {
                    lotCode: 'NEWLOT1',
                    expirationDate: new Date(2027, 0, 30)
                });

                expect(added.lot.lotCode).toEqual('NEWLOT1');
                expect(added.lot.id).toBeUndefined();
                expect(added.$isNewItem).toBe(true);
                expect(added.$deferLotCreation).toBe(true);
            });

            /**
             * Whatever the user had half typed into the new lot form must not leak into a scanned line,
             * and must still be there when they go back to it.
             */
            it('should set aside a half typed batch and put it back', function() {
                var pending = {
                    lotCode: 'HALFTYPED',
                    expirationDate: new Date(2029, 5, 1)
                };

                vm.newLot = pending;
                addLine(this.group, {
                    lotCode: 'NEWLOT1',
                    expirationDate: new Date(2027, 0, 30)
                });

                expect(vm.newLot).toBe(pending);
                expect(vm.addedLineItems[0].lot.lotCode).toEqual('NEWLOT1');
            });

            it('should add a line for a product tracked without batches', function() {
                var added = addLine(this.group, undefined);

                expect(added).toBe(vm.addedLineItems[0]);
            });

            it('should report nothing when the add was refused', function() {
                var countBefore = vm.addedLineItems.length;

                spyOn(vm, 'addProduct');

                expect(addLine(this.group, this.lot)).toBeUndefined();
                expect(vm.addedLineItems.length).toEqual(countBefore);
            });
        });

        describe('outcome', function() {

            function scan(resolved) {
                spyOn(adjustmentScanService, 'resolve').andReturn(q.resolve(resolved));

                return vm.onScan({
                    gtin: '05890123456786'
                }, {
                    id: 'trade-item-id'
                }, ADJUSTMENT_TYPE.RECEIVE);
            }

            function settle(outcome) {
                var settled = {};

                outcome.then(function(value) {
                    settled.value = value;
                }, function(rejection) {
                    settled.rejection = rejection;
                });
                rootScope.$apply();

                return settled;
            }

            function addLine(group, lot) {
                return adjustmentScanService.resolve.mostRecentCall.args[3].addLine(group, lot);
            }

            it('should resolve with the line the scan counted', function() {
                var lineItem = {
                        quantity: 84
                    },
                    settled = settle(scan(lineItem));

                expect(settled.value).toBe(lineItem);
                expect(settled.rejection).toBeUndefined();
            });

            it('should refuse a batch whose label has expired, with the wording the form shows',
                function() {
                    var outcome = scan(),
                        countBefore = vm.addedLineItems.length,
                        settled;

                    addLine(this.group, {
                        lotCode: 'EXPIRED1',
                        expirationDate: '2020-01-01'
                    });
                    settled = settle(outcome);

                    expect(settled.rejection).toEqual('stockEditLotModal.expirationDateInvalid');
                    expect(vm.addedLineItems.length).toEqual(countBefore);
                });

            it('should refuse a batch code the form would refuse', function() {
                var outcome = scan(),
                    settled;

                addLine(this.group, {
                    lotCode: 'DUPLICATE1',
                    expirationDate: '2027-01-30'
                });
                addLine(this.group, {
                    lotCode: 'DUPLICATE1',
                    expirationDate: '2027-11-30'
                });
                settled = settle(outcome);

                expect(settled.rejection).toEqual('stockEditLotModal.lotCodeInvalid');
            });

            it('should not carry a refusal over to the next scan', function() {
                var refused = scan(),
                    accepted;

                addLine(this.group, {
                    lotCode: 'EXPIRED1',
                    expirationDate: '2020-01-01'
                });

                expect(settle(refused).rejection).toEqual('stockEditLotModal.expirationDateInvalid');

                adjustmentScanService.resolve.andReturn(q.resolve());
                accepted = vm.onScan({
                    gtin: '05890123456786'
                }, {
                    id: 'trade-item-id'
                }, ADJUSTMENT_TYPE.RECEIVE);
                addLine(this.group, {
                    lotCode: 'NEWLOT1',
                    expirationDate: '2027-11-30'
                });

                expect(settle(accepted).rejection).toBeUndefined();
            });
        });
    });

    describe('canEditLot', function() {

        beforeEach(function() {
            this.lineItem = {
                lot: new LotDataBuilder().build(),
                $isNewItem: true
            };
        });

        it('should allow editing a new lot given the right to add lots', function() {
            expect(vm.canEditLot(this.lineItem)).toBe(true);
        });

        it('should not allow editing a lot the facility already recorded', function() {
            this.lineItem.$isNewItem = false;

            expect(vm.canEditLot(this.lineItem)).toBe(false);
        });

        it('should not allow editing a line without a lot', function() {
            this.lineItem.lot = undefined;

            expect(vm.canEditLot(this.lineItem)).toBe(false);
        });

        it('should not allow editing a new lot without the right to add lots', function() {
            vm.hasPermissionToAddNewLot = false;

            expect(vm.canEditLot(this.lineItem)).toBe(false);
        });

        it('should allow editing a lot the stock event will create, without that right', function() {
            vm.hasPermissionToAddNewLot = false;
            this.lineItem.$deferLotCreation = true;

            expect(vm.canEditLot(this.lineItem)).toBe(true);
        });
    });

    function initController(orderableGroups, adjustmentType) {
        return $controller('StockAdjustmentCreationController', {
            $scope: scope,
            $state: state,
            $stateParams: stateParams,
            program: program,
            facility: facility,
            adjustmentType: adjustmentType ? adjustmentType : ADJUSTMENT_TYPE.ADJUSTMENT,
            srcDstAssignments: undefined,
            user: {},
            reasons: reasons,
            orderableGroups: orderableGroups,
            displayItems: [],
            hasPermissionToAddNewLot: true,
            editLotModalService: this.editLotModalService
        });
    }

});

describe('adjustment-creation.html', function() {

    beforeEach(function() {
        module('openlmis-templates');

        inject(function($injector) {
            this.template = angular.element('<div></div>')
                .html($injector.get('$templateCache').get('stock-adjustment-creation/adjustment-creation.html'));
        });
    });

    it('should validate a line item when the user leaves its row', function() {
        expect(this.template.find('tr[ng-repeat="lineItem in vm.items"]').attr('on-row-leave'))
            .toEqual('vm.validateLineItem(lineItem)');
    });

});
