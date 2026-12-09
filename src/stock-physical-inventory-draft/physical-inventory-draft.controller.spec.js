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

describe('PhysicalInventoryDraftController', function() {

    var chooseDateModalService;

    beforeEach(function() {

        module('stock-physical-inventory-draft', function($provide) {
            chooseDateModalService = jasmine.createSpyObj('chooseDateModalService', ['show']);

            $provide.value('featureFlagService', {
                set: function() {},
                get: function() {}
            });

            $provide.factory('localStorageService', function() {
                return {
                    get: function(key) {
                        if (key === 'current_locale') {
                            return 'en';
                        }
                        return null;
                    }
                };
            });
        });
        module('admin-lot-edit');

        inject(function($injector) {
            this.$controller = $injector.get('$controller');
            this.$q = $injector.get('$q');
            this.$rootScope = $injector.get('$rootScope');
            this.$timeout = $injector.get('$timeout');
            this.scope = this.$rootScope.$new();
            this.$window = $injector.get('$window');
            this.PhysicalInventoryDataBuilder = $injector.get('PhysicalInventoryDataBuilder');
            this.PhysicalInventoryLineItemDataBuilder = $injector.get('PhysicalInventoryLineItemDataBuilder');
            this.PhysicalInventoryLineItemAdjustmentDataBuilder = $injector
                .get('PhysicalInventoryLineItemAdjustmentDataBuilder');
            this.OrderableDataBuilder = $injector.get('OrderableDataBuilder');
            this.ReasonDataBuilder = $injector.get('ReasonDataBuilder');
            this.FacilityDataBuilder = $injector.get('FacilityDataBuilder');
            this.ProgramDataBuilder = $injector.get('ProgramDataBuilder');
            this.LotDataBuilder = $injector.get('LotDataBuilder');
            this.$state = $injector.get('$state');
            this.stockmanagementUrlFactory = $injector.get('stockmanagementUrlFactory');
            this.draftFactory = $injector.get('physicalInventoryFactory');
            this.addProductsModalService = $injector.get('addProductsModalService');
            this.accessTokenFactory = $injector.get('accessTokenFactory');
            this.physicalInventoryService = $injector.get('physicalInventoryService');
            this.confirmService = $injector.get('confirmService');
            this.physicalInventoryDraftCacheService = $injector.get('physicalInventoryDraftCacheService');
            this.alertService = $injector.get('alertService');
            this.stockCardService = $injector.get('stockCardService');
            this.loadingModalService = $injector.get('loadingModalService');
            this.LotResource = $injector.get('LotResource');
            this.messageService = $injector.get('messageService');
            this.editLotModalService = $injector.get('editLotModalService');
            this.quantityUnitCalculateService = $injector.get('quantityUnitCalculateService');
            this.QUANTITY_UNIT = $injector.get('QUANTITY_UNIT');
            this.physicalInventoryScanService = $injector.get('physicalInventoryScanService');
        });

        spyOn(this.physicalInventoryService, 'submitPhysicalInventory');
        spyOn(this.physicalInventoryService, 'deleteDraft');
        spyOn(this.confirmService, 'confirm');
        spyOn(this.confirmService, 'confirmDestroy');
        spyOn(this.addProductsModalService, 'show');
        spyOn(this.$state, 'go');
        spyOn(this.draftFactory, 'saveDraft');
        spyOn(this.physicalInventoryDraftCacheService, 'cacheDraft');
        spyOn(this.alertService, 'error');
        spyOn(this.stockCardService, 'deactivateStockCard');
        spyOn(this.editLotModalService, 'show');

        this.program = new this.ProgramDataBuilder()
            .withId('1')
            .withName('HIV')
            .build();

        this.facility = new this.FacilityDataBuilder()
            .withId('10134')
            .withName('National Warehouse')
            .buildJson();

        this.lineItem1 = new this.PhysicalInventoryLineItemDataBuilder()
            .withQuantity(1)
            .withActive(true)
            .withOrderable(new this.OrderableDataBuilder()
                .withProductCode('C100')
                .withFullProductName('a')
                .build())
            .withStockAdjustments([
                new this.PhysicalInventoryLineItemAdjustmentDataBuilder()
                    .withQuantity(1)
                    .build()
            ])
            .build();

        this.lineItem2 = new this.PhysicalInventoryLineItemDataBuilder()
            .withQuantity(null)
            .withActive(true)
            .withOrderable(new this.OrderableDataBuilder()
                .withProductCode('C300')
                .withFullProductName('b')
                .build())
            .build();

        this.lineItem3 = new this.PhysicalInventoryLineItemDataBuilder()
            .withQuantity(null)
            .withOrderable(new this.OrderableDataBuilder()
                .withProductCode('C200')
                .withFullProductName('b')
                .build())
            .withLot(new this.LotDataBuilder()
                .build())
            .withActive(true)
            .buildAsAdded();

        this.lineItem4 = new this.PhysicalInventoryLineItemDataBuilder()
            .withQuantity(null)
            .withOrderable(new this.OrderableDataBuilder()
                .withProductCode('C300')
                .withFullProductName('b')
                .build())
            .withLot(new this.LotDataBuilder()
                .build())
            .build();

        this.lineItem = new this.PhysicalInventoryLineItemDataBuilder()
            .withQuantity(20)
            .withStockOnHand(10)
            .withStockAdjustments([
                new this.PhysicalInventoryLineItemAdjustmentDataBuilder()
                    .withQuantity(10)
                    .build()
            ])
            .build();

        this.draft = new this.PhysicalInventoryDataBuilder()
            .withProgramId(this.program.id)
            .withFacilityId(this.facility.id)
            .withLineItems([
                this.lineItem1,
                this.lineItem2,
                this.lineItem3,
                this.lineItem4
            ])
            .build();

        this.reasons = [
            new this.ReasonDataBuilder().buildCreditReason(),
            new this.ReasonDataBuilder().buildDebitReason()
        ];

        this.stateParams = {
            id: this.draft.id
        };

        this.quantityUnit = undefined;

        this.controllerLocals = {
            facility: this.facility,
            program: this.program,
            state: this.$state,
            $scope: this.scope,
            $stateParams: this.stateParams,
            displayLineItemsGroup: [
                [this.lineItem1],
                [this.lineItem3]
            ],
            draft: this.draft,
            addProductsModalService: this.addProductsModalService,
            editLotModalService: this.editLotModalService,
            chooseDateModalService: chooseDateModalService,
            reasons: this.reasons,
            physicalInventoryService: this.physicalInventoryService,
            stockmanagementUrlFactory: this.stockmanagementUrlFactory,
            accessTokenFactory: this.accessTokenFactory,
            confirmService: this.confirmService,
            stockCardService: this.stockCardService,
            LotResource: this.LotResource,
            hasPermissionToAddNewLot: true
        };

        this.vm = this.$controller('PhysicalInventoryDraftController', this.controllerLocals);

        this.vm.$onInit();
        this.vm.quantityUnit = this.QUANTITY_UNIT.DOSES;
    });

    describe('onScan', function() {

        beforeEach(function() {
            this.resolveSpy = spyOn(this.physicalInventoryScanService, 'resolve')
                .andReturn(this.$q.resolve());

            this.scan = {
                gtin: '05890123456786',
                lotCode: 'NEWLOT1',
                expirationDate: new Date(2027, 0, 30)
            };
            this.tradeItem = {
                id: 'trade-item-id'
            };

            this.strategyOf = function() {
                this.vm.onScan(this.scan, this.tradeItem);

                return this.resolveSpy.mostRecentCall.args[2];
            };
        });

        it('should offer the whole count to a scan, not only the rows on screen', function() {
            var strategy = this.strategyOf();

            expect(strategy.lineItems).toBe(this.draft.lineItems);
            expect(_.flatten(strategy.orderableGroups).length).toEqual(this.draft.lineItems.length);
        });

        it('should count a scanned line through the quantity change callback', function() {
            expect(this.strategyOf().onCounted).toBe(this.vm.quantityChanged);
        });

        it('should let a scan add a batch when the user may add batches', function() {
            expect(this.strategyOf().allowsNewLot).toBe(true);
        });

        it('should refuse a scanned batch the user could not have typed either', function() {
            this.vm.hasPermissionToAddNewLot = false;

            expect(this.strategyOf().allowsNewLot).toBe(false);
        });

        describe('addLine', function() {

            beforeEach(function() {
                this.group = [this.draft.lineItems[2]];
                this.group[0].orderable.identifiers = {
                    tradeItem: this.tradeItem.id
                };

                this.addLine = this.strategyOf().addLine;
            });

            it('should add a line for a batch the count does not list', function() {
                var added = this.addLine(this.group, {
                    lotCode: 'NEWLOT1',
                    expirationDate: this.scan.expirationDate
                });

                expect(added.lot.lotCode).toEqual('NEWLOT1');
                expect(added.lot.expirationDate).toEqual(this.scan.expirationDate);
                expect(added.lot.id).toBeUndefined();
                expect(this.draft.lineItems.indexOf(added)).not.toEqual(-1);
            });

            it('should mark the line so the lot is created on submit and can be edited', function() {
                var added = this.addLine(this.group, {
                    lotCode: 'NEWLOT1'
                });

                expect(added.$isNewItem).toBe(true);
                expect(added.lot.tradeItemId).toEqual(this.tradeItem.id);
                expect(added.lot.active).toBe(true);
                expect(this.vm.canEditLot(added)).toBeTruthy();
            });

            it('should start the line empty rather than copying the batch beside it', function() {
                var added = this.addLine(this.group, {
                    lotCode: 'NEWLOT1'
                });

                expect(added.quantity).toEqual(0);
                expect(added.stockOnHand).toEqual(0);
                expect(added.stockAdjustments).toEqual([]);
                expect(added.stockCardId).toBe(null);
                expect(added.$justAdded).toBe(true);
            });

            it('should add nothing for a batch the count already lists', function() {
                expect(this.addLine(this.group, {
                    id: 'lot-id',
                    lotCode: 'ABC123'
                })).toBeUndefined();
            });
        });

        describe('once the scan is counted', function() {

            it('should rebuild the rows for a line the screen was not listing', function() {
                this.resolveSpy.andReturn(this.$q.resolve(this.draft.lineItems[1]));

                this.vm.onScan(this.scan, this.tradeItem);
                this.$rootScope.$apply();

                expect(this.draft.lineItems[1].isAdded).toBe(true);
                expect(this.$state.go).toHaveBeenCalled();
            });

            it('should count a deactivated batch as back on the shelf', function() {
                this.draft.lineItems[1].active = false;
                this.resolveSpy.andReturn(this.$q.resolve(this.draft.lineItems[1]));

                this.vm.onScan(this.scan, this.tradeItem);
                this.$rootScope.$apply();

                expect(this.draft.lineItems[1].active).toBe(true);
            });

            it('should clear a search that would hide the line it just counted', function() {
                this.vm.keyword = 'something else';
                this.resolveSpy.andReturn(this.$q.resolve(this.draft.lineItems[1]));

                this.vm.onScan(this.scan, this.tradeItem);
                this.$rootScope.$apply();

                expect(this.vm.keyword).toBeUndefined();
                expect(this.stateParams.keyword).toBeUndefined();
            });

            it('should leave a line already on screen where it is', function() {
                this.resolveSpy.andReturn(this.$q.resolve(this.draft.lineItems[0]));

                this.vm.onScan(this.scan, this.tradeItem);
                this.$rootScope.$apply();

                expect(this.$state.go).not.toHaveBeenCalled();
            });
        });
    });

    describe('onInit', function() {
        it('should init displayLineItemsGroup and sort by product code properly', function() {
            expect(this.vm.displayLineItemsGroup).toEqual([
                [this.lineItem1],
                [this.lineItem3]
            ]);
        });

        it('should set showVVMStatusColumn to true if any orderable use vvm', function() {
            this.draft.lineItems[0].orderable.extraData = {
                useVVM: 'true'
            };

            this.vm.$onInit();

            expect(this.vm.showVVMStatusColumn).toBe(true);
        });

        it('should set showVVMStatusColumn to false if no orderable use vvm', function() {
            this.draft.lineItems.forEach(function(card) {
                card.orderable.extraData = {
                    useVVM: 'false'
                };
            });

            this.vm.$onInit();

            expect(this.vm.showVVMStatusColumn).toBe(false);
        });

        it('should watch paged list to group items', function() {
            this.vm.pagedLineItems = [[this.lineItem1]];
            this.vm.program.id = this.lineItem1.orderable.programs[0].programId;
            this.$rootScope.$apply();

            expect(this.vm.groupedCategories[this.lineItem1.orderable.programs[0].orderableCategoryDisplayName])
                .toEqual([[this.lineItem1]]);
        });

        it('should cache draft', function() {
            this.vm.$onInit();

            expect(this.physicalInventoryDraftCacheService.cacheDraft).toHaveBeenCalledWith(this.draft);
        });
    });

    it('should reload with page and keyword when search', function() {
        this.vm.keyword = '200';
        this.vm.search();

        var params = {
            page: 0,
            keyword: '200',
            id: this.draft.id,
            noReload: true,
            program: this.program,
            facility: this.facility
        };

        expect(this.$state.go).toHaveBeenCalledWith('', params, {
            reload: ''
        });
    });

    it('should only pass items not added yet to add products modal', function() {
        var deferred = this.$q.defer();
        deferred.resolve();
        this.addProductsModalService.show.andReturn(deferred.promise);

        this.vm.addProducts();

        expect(this.addProductsModalService.show).toHaveBeenCalledWith([
            this.lineItem2,
            this.lineItem4,
            asd(this.lineItem1.orderable),
            asd(this.lineItem3.orderable)
        ], this.draft, true);
    });

    function asd(orderable) {
        return {
            lot: null,
            orderable: orderable,
            quantity: null,
            stockAdjustments: [],
            stockOnHand: null,
            vvmStatus: null,
            $allLotsAdded: true
        };
    }

    describe('saveDraft', function() {

        it('should open confirmation modal', function() {
            this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
            this.draftFactory.saveDraft.andReturn(this.$q.defer().promise);

            this.vm.saveDraft();
            this.$rootScope.$apply();

            expect(this.confirmService.confirmDestroy).toHaveBeenCalledWith(
                'stockPhysicalInventoryDraft.saveDraft',
                'stockPhysicalInventoryDraft.save'
            );
        });

        it('should save draft', function() {
            this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
            this.draftFactory.saveDraft.andReturn(this.$q.defer().promise);
            this.draftFactory.saveDraft.andReturn(this.$q.resolve());
            spyOn(this.LotResource.prototype, 'create');

            this.vm.saveDraft();
            this.$rootScope.$apply();

            expect(this.draftFactory.saveDraft).toHaveBeenCalledWith(this.draft);
        });

        it('should cache draft', function() {
            this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
            this.draftFactory.saveDraft.andReturn(this.$q.resolve());

            this.$rootScope.$apply();

            this.vm.saveDraft();

            expect(this.physicalInventoryDraftCacheService.cacheDraft).toHaveBeenCalledWith(this.draft);
        });

        it('should keep created lot on line item when another lot fails to be created', function() {
            var $q = this.$q,
                cachedLotIds = [],
                createdLot = new this.LotDataBuilder()
                    .withCode('LOT-B')
                    .build(),
                newLineItem = new this.PhysicalInventoryLineItemDataBuilder()
                    .withOrderable(new this.OrderableDataBuilder().build())
                    .withQuantity(20)
                    .build(),
                duplicatedLineItem = new this.PhysicalInventoryLineItemDataBuilder()
                    .withOrderable(new this.OrderableDataBuilder().build())
                    .withQuantity(30)
                    .build();

            newLineItem.lot = {
                lotCode: 'LOT-B'
            };
            newLineItem.$isNewItem = true;
            duplicatedLineItem.lot = {
                lotCode: 'lot-a'
            };
            duplicatedLineItem.$isNewItem = true;
            this.draft.lineItems.push(newLineItem, duplicatedLineItem);

            this.confirmService.confirmDestroy.andReturn($q.resolve());
            this.draftFactory.saveDraft.andReturn($q.resolve());
            spyOn(this.LotResource.prototype, 'create').andCallFake(function(lot) {
                if (lot.lotCode === 'lot-a') {
                    return $q.reject({
                        data: {
                            messageKey: 'referenceData.error.lot.lotCode.mustBeUnique'
                        }
                    });
                }
                return $q.resolve(lot.lotCode === 'LOT-B' ? createdLot : angular.extend({
                    id: 'lot-c-id'
                }, lot));
            });

            this.physicalInventoryDraftCacheService.cacheDraft.andCallFake(function() {
                cachedLotIds.push(newLineItem.lot.id);
            });

            this.vm.saveDraft();
            this.$rootScope.$apply();

            expect(this.draftFactory.saveDraft).not.toHaveBeenCalled();
            expect(cachedLotIds).toEqual([createdLot.id]);
            expect(newLineItem.lot).toEqual(createdLot);
            expect(newLineItem.$isNewItem).toBe(false);
            expect(duplicatedLineItem.$isNewItem).toBe(true);

            duplicatedLineItem.lot.lotCode = 'LOT-C';
            this.vm.saveDraft();
            this.$rootScope.$apply();

            expect(this.draftFactory.saveDraft).toHaveBeenCalledWith(this.draft);
            expect(newLineItem.lot.id).toEqual(createdLot.id);
            expect(duplicatedLineItem.lot.id).toEqual('lot-c-id');
            expect(this.LotResource.prototype.create.callCount).toBe(3);
        });

        it('should keep created lot on line item when another lot fails with an unrecognised error', function() {
            var $q = this.$q,
                failing = true,
                cachedLotIds = [],
                createdLot = new this.LotDataBuilder()
                    .withCode('LOT-B')
                    .build(),
                newLineItem = new this.PhysicalInventoryLineItemDataBuilder()
                    .withOrderable(new this.OrderableDataBuilder().build())
                    .withQuantity(20)
                    .build(),
                failingLineItem = new this.PhysicalInventoryLineItemDataBuilder()
                    .withOrderable(new this.OrderableDataBuilder().build())
                    .withQuantity(30)
                    .build();

            newLineItem.lot = {
                lotCode: 'LOT-B'
            };
            newLineItem.$isNewItem = true;
            failingLineItem.lot = {
                lotCode: 'LOT-C'
            };
            failingLineItem.$isNewItem = true;
            this.draft.lineItems.push(failingLineItem, newLineItem);

            this.confirmService.confirmDestroy.andReturn($q.resolve());
            this.draftFactory.saveDraft.andReturn($q.resolve());
            spyOn(this.LotResource.prototype, 'create').andCallFake(function(lot) {
                if (lot.lotCode === 'LOT-C' && failing) {
                    return $q.reject({
                        data: {
                            message: 'Server error'
                        }
                    });
                }
                return $q.resolve(lot.lotCode === 'LOT-B' ? createdLot : angular.extend({
                    id: 'lot-c-id'
                }, lot));
            });

            this.physicalInventoryDraftCacheService.cacheDraft.andCallFake(function() {
                cachedLotIds.push(newLineItem.lot.id);
            });

            this.vm.saveDraft();
            this.$rootScope.$apply();

            expect(this.draftFactory.saveDraft).not.toHaveBeenCalled();
            expect(this.alertService.error).toHaveBeenCalledWith('Server error', 'LOT-C');
            expect(cachedLotIds).toEqual([createdLot.id]);
            expect(newLineItem.lot).toEqual(createdLot);
            expect(failingLineItem.$isNewItem).toBe(true);

            failing = false;
            this.vm.saveDraft();
            this.$rootScope.$apply();

            expect(this.draftFactory.saveDraft).toHaveBeenCalledWith(this.draft);
            expect(failingLineItem.lot.id).toEqual('lot-c-id');
            expect(this.LotResource.prototype.create.callCount).toBe(3);
        });

        it('should tell the user to start a new physical inventory and go to the list if it was already submitted',
            function() {
                this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
                this.draftFactory.saveDraft.andReturn(this.$q.reject({
                    data: {
                        messageKey: 'stockmanagement.error.physicalInventory.isSubmitted',
                        message: 'You can\'t modify physical inventory that is submitted.'
                    }
                }));

                this.vm.saveDraft();
                this.$rootScope.$apply();

                expect(this.alertService.error).toHaveBeenCalledWith('stockPhysicalInventory.alreadySubmitted');
                expect(this.$state.go).toHaveBeenCalledWith('openlmis.stockmanagement.physicalInventory',
                    this.stateParams, {
                        reload: true
                    });
            });

        it('should show the error and stay on the draft when saving fails for any other reason', function() {
            this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
            this.draftFactory.saveDraft.andReturn(this.$q.reject({
                data: {
                    message: 'error occurred'
                }
            }));

            this.vm.saveDraft();
            this.$rootScope.$apply();

            expect(this.alertService.error).toHaveBeenCalledWith('error occurred');
            expect(this.$state.go).not.toHaveBeenCalled();
        });
    });

    describe('submit', function() {

        it('should highlight empty quantities before submit', function() {
            this.lineItem1.active = true;
            this.lineItem3.active = true;
            this.vm.submit();

            expect(this.lineItem1.quantityInvalid).toBeFalsy();
            expect(this.lineItem3.quantityInvalid).toBeTruthy();
        });

        it('should not show modal for occurred date if any quantity missing', function() {
            this.lineItem1.active = true;
            this.lineItem3.active = true;
            this.vm.submit();

            expect(chooseDateModalService.show).not.toHaveBeenCalled();
        });

        it('should show modal for occurred date if no quantity missing', function() {
            this.lineItem1.active = true;
            this.lineItem3.active = true;
            this.lineItem3.quantity = 1234;
            this.lineItem3.quantity = 123;
            this.lineItem1.stockAdjustments = [{
                quantity: 1234,
                reason: {
                    reasonType: 'CREDIT'
                }
            }];
            this.lineItem3.stockAdjustments = [{
                quantity: 123,
                reason: {
                    reasonType: 'CREDIT'
                }
            }];
            this.lineItem1.unaccountedQuantity = 0;
            this.lineItem3.unaccountedQuantity = 0;
            var deferred = this.$q.defer();
            deferred.resolve();
            chooseDateModalService.show.andReturn(deferred.promise);

            this.vm.submit();

            expect(chooseDateModalService.show).toHaveBeenCalled();
        });

    });

    /**
     * A count creates the batches it added when it is submitted, so this path only runs for a draft
     * that scanned or typed one. Anything the create refuses has to reach the user - it used to be
     * swallowed, leaving the submit failing with nothing on screen.
     */
    describe('submitting a count that added batches', function() {

        beforeEach(function() {
            /*
             * submit() refuses a draft with any invalid row before it ever reaches the batches, so the
             * two displayed rows have to be countable first.
             */
            this.lineItem1.active = true;
            this.lineItem3.active = true;
            this.lineItem3.quantity = 123;
            this.lineItem1.stockAdjustments = [{
                quantity: 1,
                reason: {
                    reasonType: 'CREDIT'
                }
            }];
            this.lineItem3.stockAdjustments = [{
                quantity: 123,
                reason: {
                    reasonType: 'CREDIT'
                }
            }];
            this.lineItem1.unaccountedQuantity = 0;
            this.lineItem3.unaccountedQuantity = 0;
            chooseDateModalService.show.andReturn(this.$q.resolve({}));

            this.newLine = this.lineItem3;
            this.newLine.$isNewItem = true;
            this.newLine.orderable.identifiers = {
                tradeItem: 'trade-item-id'
            };
            this.newLine.lot = {
                lotCode: 'NEWLOT1',
                expirationDate: new Date(2027, 0, 30),
                tradeItemId: 'trade-item-id',
                active: true
            };

            this.physicalInventoryService.submitPhysicalInventory.andReturn(this.$q.resolve());
            this.confirmService.confirm.andReturn(this.$q.reject());
            spyOn(this.physicalInventoryDraftCacheService, 'removeById');

            this.submitWithLotFailure = function(rejection) {
                spyOn(this.LotResource.prototype, 'create').andReturn(this.$q.reject(rejection));
                this.vm.submit();
                this.$rootScope.$apply();
            };
        });

        it('should create the added batch and carry its id onto the line', function() {
            spyOn(this.LotResource.prototype, 'create').andReturn(this.$q.resolve({
                id: 'created-lot-id',
                lotCode: 'NEWLOT1',
                tradeItemId: 'trade-item-id'
            }));

            this.vm.submit();
            this.$rootScope.$apply();

            expect(this.LotResource.prototype.create).toHaveBeenCalled();
            expect(this.newLine.$isNewItem).toBe(false);
            expect(this.physicalInventoryService.submitPhysicalInventory).toHaveBeenCalled();
        });

        it('should name a batch code that is already taken', function() {
            this.submitWithLotFailure({
                data: {
                    messageKey: 'referenceData.error.lot.lotCode.mustBeUnique'
                }
            });

            expect(this.alertService.error).toHaveBeenCalledWith(
                'stockPhysicalInventoryDraft.lotCodeMustBeUnique', 'NEWLOT1'
            );

            expect(this.physicalInventoryService.submitPhysicalInventory).not.toHaveBeenCalled();
        });

        it('should explain the length rule for a batch code that is too long', function() {
            spyOn(this.messageService, 'get').andCallFake(function(key) {
                return key;
            });
            this.submitWithLotFailure({
                data: {
                    messageKey: 'referenceData.error.lot.lotCode.tooLong',
                    message: 'Lot code must be at most 20 characters long'
                }
            });

            expect(this.alertService.error).toHaveBeenCalledWith(
                'Lot code must be at most 20 characters long',
                'stockEditLotModal.changeLotCodes'
            );
        });

        it('should name a product that cannot carry a batch', function() {
            this.submitWithLotFailure({
                data: {
                    messageKey: 'referenceData.error.lot.tradeItem.required'
                }
            });

            expect(this.alertService.error).toHaveBeenCalledWith(
                'stockPhysicalInventoryDraft.tradeItemRequuiredToAddLotCode', 'NEWLOT1'
            );
        });

        /**
         * No permission to create batches, a server error, a dropped connection - none of these carry
         * a message key this screen knows, and all of them used to end as a closed spinner and silence.
         */
        it('should report a refusal it does not recognise', function() {
            this.submitWithLotFailure({
                data: {
                    message: 'You do not have permission to create lots'
                }
            });

            expect(this.alertService.error)
                .toHaveBeenCalledWith('You do not have permission to create lots', 'NEWLOT1');

            expect(this.physicalInventoryService.submitPhysicalInventory).not.toHaveBeenCalled();
        });

        it('should still say something when the failure carries no message at all', function() {
            this.submitWithLotFailure({});

            expect(this.alertService.error).toHaveBeenCalledWith(
                this.messageService.get('stockPhysicalInventoryDraft.submitFailed')
            );
        });

        it('should survive a failure that is not a response at all', function() {
            var context = this;

            expect(function() {
                context.submitWithLotFailure(new Error('boom'));
            }).not.toThrow();

            expect(this.alertService.error).toHaveBeenCalledWith(
                this.messageService.get('stockPhysicalInventoryDraft.submitFailed')
            );
        });
    });

    describe('hideLineItem', function() {

        it('should hide item', function() {
            this.draft.lineItems[0] = {
                displayLotMessage: 'product',
                orderable: {
                    fullProductName: 'product'
                }
            };

            this.confirmDeferred = this.$q.defer();
            this.deactivateStockCardDeferred = this.$q.defer();

            this.confirmService.confirm.andReturn(this.confirmDeferred.promise);
            this.stockCardService.deactivateStockCard.andReturn(this.deactivateStockCardDeferred.promise);

            this.vm.hideLineItem(this.draft.lineItems[0]);

            this.confirmDeferred.resolve();
            this.deactivateStockCardDeferred.resolve();

            this.$rootScope.$apply();

            expect(this.physicalInventoryDraftCacheService.cacheDraft).toHaveBeenCalledWith(this.draft);
        });
    });

    describe('deleteLineItem', function() {

        it('should remove newly added item from draft', function() {
            const newItem = {
                $justAdded: true
            };
            this.draft.lineItems.push(newItem);
            const originalLength = this.draft.lineItems.length;

            this.vm.deleteLineItem(newItem);

            expect(this.draft.lineItems.length).toBe(originalLength - 1);
            expect(this.draft.lineItems.indexOf(newItem)).toBe(-1);
            expect(this.physicalInventoryDraftCacheService.cacheDraft).toHaveBeenCalledWith(this.draft);
        });
    });

    describe('when submit pass validations', function() {
        beforeEach(function() {
            this.lineItem1.active = true;
            this.lineItem3.active = true;
            this.lineItem3.quantity = 1234;
            this.lineItem3.quantity = 123;
            this.lineItem1.stockAdjustments = [{
                quantity: 1234,
                reason: {
                    reasonType: 'CREDIT'
                }
            }];
            this.lineItem3.stockAdjustments = [{
                quantity: 123,
                reason: {
                    reasonType: 'CREDIT'
                }
            }];
            this.lineItem1.unaccountedQuantity = 0;
            this.lineItem3.unaccountedQuantity = 0;
            spyOn(this.$window, 'open').andCallThrough();
            chooseDateModalService.show.andReturn(this.$q.when({}));
            spyOn(this.accessTokenFactory, 'addAccessToken').andCallThrough();
        });

        it('and choose "print" should open report and change state', function() {
            this.physicalInventoryService.submitPhysicalInventory
                .andReturn(this.$q.when());
            this.confirmService.confirm.andReturn(this.$q.when());

            spyOn(this.vm, 'showInDoses').andReturn(true);

            this.draft.id = 1;
            this.vm.submit();
            this.$rootScope.$apply();

            expect(this.$window.open).toHaveBeenCalledWith(
                this.stockmanagementUrlFactory('/api/physicalInventories/1?format=pdf' +
                    '&showInDoses=true&lang=en'),
                '_blank'
            );

            expect(this.accessTokenFactory.addAccessToken).toHaveBeenCalled();

            expect(this.$state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries',
                {
                    program: this.program.id,
                    facility: this.facility.id,
                    includeInactive: false,
                    page: 0,
                    size: 10
                });
        });

        it('and choose "no" should change this.$state and not open report', function() {
            this.physicalInventoryService.submitPhysicalInventory
                .andReturn(this.$q.when());
            this.confirmService.confirm.andReturn(this.$q.reject());

            this.draft.id = 1;
            this.vm.submit();
            this.$rootScope.$apply();

            expect(this.$window.open).not.toHaveBeenCalled();
            expect(this.accessTokenFactory.addAccessToken).not.toHaveBeenCalled();
            expect(this.$state.go).toHaveBeenCalledWith('openlmis.stockmanagement.stockCardSummaries',
                {
                    program: this.program.id,
                    facility: this.facility.id,
                    includeInactive: false,
                    page: 0,
                    size: 10
                });
        });

        it('and service call failed should not open report and not change state', function() {
            this.physicalInventoryService.submitPhysicalInventory.andReturn(this.$q.reject());

            this.vm.submit();
            this.$rootScope.$apply();

            expect(this.$window.open).not.toHaveBeenCalled();
            expect(this.accessTokenFactory.addAccessToken).not.toHaveBeenCalled();
            expect(this.$state.go).not.toHaveBeenCalled();
        });

        it('should tell the user to start a new physical inventory and go to the list if it was already submitted',
            function() {
                this.physicalInventoryService.submitPhysicalInventory.andReturn(this.$q.reject({
                    data: {
                        messageKey: 'stockmanagement.error.physicalInventory.draft.submit'
                    }
                }));

                this.vm.submit();
                this.$rootScope.$apply();

                expect(this.alertService.error).toHaveBeenCalledWith('stockPhysicalInventory.alreadySubmitted');
                expect(this.$state.go).toHaveBeenCalledWith('openlmis.stockmanagement.physicalInventory',
                    this.stateParams, {
                        reload: true
                    });
            });

        it('should show the error and keep the cached draft when submit fails for any other reason', function() {
            spyOn(this.physicalInventoryDraftCacheService, 'removeById');

            this.physicalInventoryService.submitPhysicalInventory.andReturn(this.$q.reject({
                data: {
                    message: 'error occurred'
                }
            }));

            this.vm.submit();
            this.$rootScope.$apply();

            expect(this.alertService.error).toHaveBeenCalledWith('error occurred');
            expect(this.physicalInventoryDraftCacheService.removeById).not.toHaveBeenCalled();
            expect(this.$state.go).not.toHaveBeenCalled();
        });
    });

    it('should aggregate given field values', function() {
        var orderable = {
            netContent: 88
        };
        var lineItem1 = new this.PhysicalInventoryLineItemDataBuilder()
            .withQuantity(2)
            .withStockOnHand(233)
            .withOrderable(orderable)
            .build();

        var lineItem2 = new this.PhysicalInventoryLineItemDataBuilder()
            .withQuantity(1)
            .withStockOnHand(null)
            .build();

        var lineItems = [lineItem1, lineItem2];

        expect(this.vm.calculate(lineItems, 'quantity')).toEqual(3);
        expect(this.vm.calculate(lineItems, 'stockOnHand')).toEqual(233);
    });

    describe('checkUnaccountedStockAdjustments', function() {

        it('should assign unaccounted value to line item', function() {
            expect(this.lineItem.unaccountedQuantity).toBe(undefined);

            this.lineItem.quantity = 30;
            this.vm.checkUnaccountedStockAdjustments(this.lineItem);

            expect(this.lineItem.unaccountedQuantity).toBe(10);
        });

        it('should assign 0 as unaccounted value to line item', function() {
            expect(this.lineItem.unaccountedQuantity).toBe(undefined);

            this.lineItem.quantity = 20;
            this.vm.checkUnaccountedStockAdjustments(this.lineItem);

            expect(this.lineItem.unaccountedQuantity).toBe(0);
        });

    });

    describe('quantityChanged', function() {

        it('should update progress', function() {
            spyOn(this.vm, 'updateProgress');

            this.vm.quantityChanged(this.lineItem);

            expect(this.vm.updateProgress).toHaveBeenCalled();
        });

        it('should validate quantity', function() {
            spyOn(this.vm, 'validateQuantity');

            this.vm.quantityChanged(this.lineItem);

            expect(this.vm.validateQuantity).toHaveBeenCalledWith(this.lineItem);
        });

        it('should check unaccounted stock adjustments', function() {
            spyOn(this.vm, 'checkUnaccountedStockAdjustments');

            this.vm.quantityChanged(this.lineItem);

            expect(this.vm.checkUnaccountedStockAdjustments).toHaveBeenCalledWith(this.lineItem);
        });

        it('should validate unaccounted quantity', function() {
            spyOn(this.vm, 'validateUnaccountedQuantity');

            this.vm.quantityChanged(this.lineItem);

            expect(this.vm.validateUnaccountedQuantity).toHaveBeenCalledWith(this.lineItem);
        });

    });

    describe('validateOnPageChange', function() {

        it('should show errors of an already submitted draft once the view is linked', function() {
            this.stateParams.isSubmitted = true;
            spyOn(this.scope, '$broadcast');

            this.$controller('PhysicalInventoryDraftController', this.controllerLocals);

            expect(this.scope.$broadcast).not.toHaveBeenCalledWith('openlmis-form-submit');

            this.$timeout.flush();

            expect(this.scope.$broadcast).toHaveBeenCalledWith('openlmis-form-submit');
        });

        it('should not show errors of a draft that was not submitted yet', function() {
            this.stateParams.isSubmitted = false;
            spyOn(this.scope, '$broadcast');

            this.$controller('PhysicalInventoryDraftController', this.controllerLocals);
            this.$timeout.flush();

            expect(this.scope.$broadcast).not.toHaveBeenCalledWith('openlmis-form-submit');
        });

    });

    describe('addProduct', function() {

        it('should reload current state after adding product', function() {
            this.addProductsModalService.show.andReturn(this.$q.resolve());

            this.vm.addProducts();
            this.$rootScope.$apply();

            expect(this.$state.go).toHaveBeenCalledWith(this.$state.current.name, this.stateParams, {
                reload: this.$state.current.name
            });
        });

    });

    describe('delete', function() {

        it('should open confirmation modal', function() {
            this.confirmService.confirmDestroy.andReturn(this.$q.resolve());

            this.vm.delete();
            this.$rootScope.$apply();

            expect(this.confirmService.confirmDestroy).toHaveBeenCalledWith(
                'stockPhysicalInventoryDraft.deleteDraft',
                'stockPhysicalInventoryDraft.delete'
            );
        });

        it('should go to the physical inventory screen after deleting draft', function() {
            this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
            this.physicalInventoryService.deleteDraft.andReturn(this.$q.resolve());

            this.vm.delete();
            this.$rootScope.$apply();

            expect(this.$state.go).toHaveBeenCalledWith(
                'openlmis.stockmanagement.physicalInventory',
                this.stateParams, {
                    reload: true
                }
            );
        });

        it('should tell the user to start a new physical inventory and go to the list if it was already submitted',
            function() {
                this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
                this.physicalInventoryService.deleteDraft.andReturn(this.$q.reject({
                    data: {
                        messageKey: 'stockmanagement.error.physicalInventory.isSubmitted'
                    }
                }));

                this.vm.delete();
                this.$rootScope.$apply();

                expect(this.alertService.error).toHaveBeenCalledWith('stockPhysicalInventory.alreadySubmitted');
                expect(this.$state.go).toHaveBeenCalledWith('openlmis.stockmanagement.physicalInventory',
                    this.stateParams, {
                        reload: true
                    });
            });

        it('should tell the user the draft was already deleted and go to the list', function() {
            this.confirmService.confirmDestroy.andReturn(this.$q.resolve());
            this.physicalInventoryService.deleteDraft.andReturn(this.$q.reject({
                status: 404,
                data: {
                    messageKey: 'stockmanagement.error.physicalInventory.notFound'
                }
            }));

            this.vm.delete();
            this.$rootScope.$apply();

            expect(this.alertService.error).toHaveBeenCalledWith('stockPhysicalInventory.alreadyDeleted');
            expect(this.$state.go).toHaveBeenCalledWith('openlmis.stockmanagement.physicalInventory',
                this.stateParams, {
                    reload: true
                });
        });
    });

});
