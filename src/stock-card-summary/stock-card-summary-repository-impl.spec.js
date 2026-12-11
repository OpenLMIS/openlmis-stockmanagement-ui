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

describe('StockCardSummaryRepositoryImpl', function() {

    var $rootScope, $q, $httpBackend, stockCardSummaryRepositoryImpl, StockCardSummaryRepositoryImpl,
        lotService, OrderableResource, StockCardSummaryDataBuilder, LotDataBuilder,
        PageDataBuilder, CanFulfillForMeEntryDataBuilder, OrderableDataBuilder,
        stockCardSummary1, stockCardSummary2, lots, orderables, dateUtils, StockCardSummaryResource,
        currentUserService;

    beforeEach(function() {
        module('openlmis-pagination');
        module('stock-card-summary', function($provide) {
            $provide.factory('OrderableResource', function() {
                return function() {
                    OrderableResource = jasmine.createSpyObj('OrderableResource', ['query']);
                    return OrderableResource;
                };
            });

            $provide.factory('StockCardSummaryResource', function() {
                return function() {
                    StockCardSummaryResource = jasmine.createSpyObj('StockCardSummaryResource', ['query']);
                    return StockCardSummaryResource;
                };
            });

            currentUserService = jasmine.createSpyObj('currentUserService', ['getUserInfo']);
            $provide.service('currentUserService', function() {
                return currentUserService;
            });
        });

        inject(function($injector) {
            StockCardSummaryRepositoryImpl = $injector.get('StockCardSummaryRepositoryImpl');
            $rootScope = $injector.get('$rootScope');
            $q = $injector.get('$q');
            $httpBackend = $injector.get('$httpBackend');
            StockCardSummaryDataBuilder = $injector.get('StockCardSummaryDataBuilder');
            CanFulfillForMeEntryDataBuilder = $injector.get('CanFulfillForMeEntryDataBuilder');
            LotDataBuilder = $injector.get('LotDataBuilder');
            OrderableDataBuilder = $injector.get('OrderableDataBuilder');
            PageDataBuilder = $injector.get('PageDataBuilder');
            dateUtils = $injector.get('dateUtils');
            lotService = $injector.get('lotService');
            this.offlineService = $injector.get('offlineService');
        });

        stockCardSummaryRepositoryImpl = new StockCardSummaryRepositoryImpl();

        stockCardSummary1 = new StockCardSummaryDataBuilder()
            .withCanFulfillForMeEntry(new CanFulfillForMeEntryDataBuilder()
                .withoutStockCard()
                .buildJson())
            .withCanFulfillForMeEntry(new CanFulfillForMeEntryDataBuilder()
                .buildJson())
            .buildJson();
        stockCardSummary2 = new StockCardSummaryDataBuilder()
            .withCanFulfillForMeEntry(new CanFulfillForMeEntryDataBuilder()
                .buildJson())
            .buildJson();

        lots = [
            new LotDataBuilder()
                .withId(stockCardSummary1.canFulfillForMe[0].lot.id)
                .build(),
            new LotDataBuilder()
                .withId(stockCardSummary1.canFulfillForMe[2].lot.id)
                .build(),
            new LotDataBuilder()
                .withId(stockCardSummary2.canFulfillForMe[0].lot.id)
                .build(),
            new LotDataBuilder()
                .withId(stockCardSummary2.canFulfillForMe[1].lot.id)
                .build()
        ];

        orderables = [
            new OrderableDataBuilder()
                .withId(stockCardSummary1.canFulfillForMe[0].orderable.id)
                .build(),
            new OrderableDataBuilder()
                .withId(stockCardSummary1.canFulfillForMe[1].orderable.id)
                .build(),
            new OrderableDataBuilder()
                .withId(stockCardSummary1.canFulfillForMe[2].orderable.id)
                .build(),
            new OrderableDataBuilder()
                .withId(stockCardSummary2.canFulfillForMe[0].orderable.id)
                .build(),
            new OrderableDataBuilder()
                .withId(stockCardSummary2.canFulfillForMe[1].orderable.id)
                .build()
        ];

        this.user1 = {
            id: 'user_1'
        };

        spyOn(lotService, 'query').andReturn($q.resolve(new PageDataBuilder()
            .withContent(lots)
            .build()));

        spyOn(this.offlineService, 'isOffline').andReturn(false);

        currentUserService.getUserInfo.andReturn($q.resolve(this.user1));
    });

    describe('query', function() {

        var summariesPage, params;

        beforeEach(function() {
            params = {
                page: 0,
                size: 10,
                param: 'param'
            };

            summariesPage = new PageDataBuilder()
                .withContent([stockCardSummary1, stockCardSummary2])
                .build();

            OrderableResource.query.andReturn($q.resolve(new PageDataBuilder().withContent(orderables)
                .build()));
        });

        it('should resolve to combined server responses if requests were successful', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));

            var result;
            stockCardSummaryRepositoryImpl.query(params)
                .then(function(response) {
                    result = response;
                });

            $rootScope.$apply();

            expect(result.content[0].orderable).toEqual(orderables[0]);

            checkCanFulfillForMeEntry(result.content[0].canFulfillForMe[0], orderables[0], lots[0],
                stockCardSummary1.canFulfillForMe[0].stockCard,
                stockCardSummary1.canFulfillForMe[0].occurredDate,
                stockCardSummary1.canFulfillForMe[0].processedDate);
            checkCanFulfillForMeEntry(result.content[0].canFulfillForMe[1], orderables[1]);
            checkCanFulfillForMeEntry(result.content[0].canFulfillForMe[2], orderables[2], lots[1],
                stockCardSummary1.canFulfillForMe[2].stockCard,
                stockCardSummary1.canFulfillForMe[2].occurredDate,
                stockCardSummary1.canFulfillForMe[2].processedDate);

            expect(result.content[1].orderable).toEqual(orderables[3]);

            checkCanFulfillForMeEntry(result.content[1].canFulfillForMe[0], orderables[3], lots[2],
                stockCardSummary2.canFulfillForMe[0].stockCard,
                stockCardSummary2.canFulfillForMe[0].occurredDate,
                stockCardSummary2.canFulfillForMe[0].processedDate);
            checkCanFulfillForMeEntry(result.content[1].canFulfillForMe[1], orderables[4], lots[3],
                stockCardSummary2.canFulfillForMe[1].stockCard,
                stockCardSummary2.canFulfillForMe[1].occurredDate,
                stockCardSummary2.canFulfillForMe[1].processedDate);
        });

        it('should return proper combined responses in offline mode', function() {
            this.offlineService.isOffline.andReturn(true);
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));

            var result;
            stockCardSummaryRepositoryImpl.query(params)
                .then(function(response) {
                    result = response;
                });

            $rootScope.$apply();

            expect(result.content.length).toEqual(2);
            expect(result.content[0].orderable).toEqual(orderables[0]);

            checkCanFulfillForMeEntry(result.content[0].canFulfillForMe[0], orderables[0], lots[0],
                stockCardSummary1.canFulfillForMe[0].stockCard,
                stockCardSummary1.canFulfillForMe[0].occurredDate,
                stockCardSummary1.canFulfillForMe[0].processedDate);
            checkCanFulfillForMeEntry(result.content[0].canFulfillForMe[1], orderables[1]);
            checkCanFulfillForMeEntry(result.content[0].canFulfillForMe[2], orderables[2], lots[1],
                stockCardSummary1.canFulfillForMe[2].stockCard,
                stockCardSummary1.canFulfillForMe[2].occurredDate,
                stockCardSummary1.canFulfillForMe[2].processedDate);

            expect(result.content[1].orderable).toEqual(orderables[3]);

            checkCanFulfillForMeEntry(result.content[1].canFulfillForMe[0], orderables[3], lots[2],
                stockCardSummary2.canFulfillForMe[0].stockCard,
                stockCardSummary2.canFulfillForMe[0].occurredDate,
                stockCardSummary2.canFulfillForMe[0].processedDate);
            checkCanFulfillForMeEntry(result.content[1].canFulfillForMe[1], orderables[4], lots[3],
                stockCardSummary2.canFulfillForMe[1].stockCard,
                stockCardSummary2.canFulfillForMe[1].occurredDate,
                stockCardSummary2.canFulfillForMe[1].processedDate);
        });

        it('should cache a full query under the plain document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var fullParams = {
                programId: 'program-id',
                facilityId: 'facility-id'
            };

            stockCardSummaryRepositoryImpl.query(fullParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(fullParams, 'program-id/facility-id/user_1');
        });

        it('should cache a non-empty query under its own document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var nonEmptyParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                nonEmptyOnly: true
            };

            stockCardSummaryRepositoryImpl.query(nonEmptyParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(nonEmptyParams, 'program-id/facility-id/user_1/nonEmptyOnly');
        });

        it('should read a non-empty query from the full document when offline', function() {
            this.offlineService.isOffline.andReturn(true);
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var nonEmptyParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                nonEmptyOnly: true
            };

            stockCardSummaryRepositoryImpl.query(nonEmptyParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(nonEmptyParams, 'program-id/facility-id/user_1');
        });

        it('should cache a shipment query for given orderables under its own document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var orderableParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                orderableId: ['orderable-1', 'orderable-2']
            };

            stockCardSummaryRepositoryImpl.query(orderableParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(orderableParams, 'program-id/facility-id/user_1/narrowed');
        });

        it('should cache an as-of-date query under its own document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var asOfDateParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                asOfDate: '2026-11-01'
            };

            stockCardSummaryRepositoryImpl.query(asOfDateParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(asOfDateParams, 'program-id/facility-id/user_1/narrowed');
        });

        it('should cache a non-empty query for given orderables under its own document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var nonEmptyOrderableParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                nonEmptyOnly: true,
                orderableId: ['orderable-1']
            };

            stockCardSummaryRepositoryImpl.query(nonEmptyOrderableParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(nonEmptyOrderableParams, 'program-id/facility-id/user_1/narrowed');
        });

        it('should cache a query with no orderable ids under the plain document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var noOrderableParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                orderableId: []
            };

            stockCardSummaryRepositoryImpl.query(noOrderableParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(noOrderableParams, 'program-id/facility-id/user_1');
        });

        it('should cache a non-empty query with empty search fields under the non-empty document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var emptySearchParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                nonEmptyOnly: true,
                orderableCode: undefined,
                orderableName: undefined,
                lotCode: undefined
            };

            stockCardSummaryRepositoryImpl.query(emptySearchParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(emptySearchParams, 'program-id/facility-id/user_1/nonEmptyOnly');
        });

        it('should cache a non-empty query searched by product code under its own document', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var searchParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                nonEmptyOnly: true,
                orderableCode: 'C100',
                orderableName: undefined,
                lotCode: undefined
            };

            stockCardSummaryRepositoryImpl.query(searchParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(searchParams, 'program-id/facility-id/user_1/narrowed');
        });

        it('should read a query for given orderables from the full document when offline', function() {
            this.offlineService.isOffline.andReturn(true);
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            var orderableParams = {
                programId: 'program-id',
                facilityId: 'facility-id',
                orderableId: ['orderable-1']
            };

            stockCardSummaryRepositoryImpl.query(orderableParams);
            $rootScope.$apply();

            expect(StockCardSummaryResource.query)
                .toHaveBeenCalledWith(orderableParams, 'program-id/facility-id/user_1');
        });

        it('should request each orderable and lot id once', function() {
            var orderable = new OrderableDataBuilder().buildJson(),
                lot = new LotDataBuilder().build(),
                summary = new StockCardSummaryDataBuilder()
                    .withOrderable(orderable)
                    .withCanFulfillForMe([
                        new CanFulfillForMeEntryDataBuilder()
                            .withOrderable(orderable)
                            .withLot(lot)
                            .buildJson(),
                        new CanFulfillForMeEntryDataBuilder()
                            .withOrderable(orderable)
                            .withLot(lot)
                            .buildJson()
                    ])
                    .buildJson();

            StockCardSummaryResource.query.andReturn($q.resolve(new PageDataBuilder()
                .withContent([summary])
                .build()));

            stockCardSummaryRepositoryImpl.query(params);
            $rootScope.$apply();

            expect(OrderableResource.query).toHaveBeenCalledWith({
                id: [orderable.id]
            });

            expect(lotService.query).toHaveBeenCalledWith({
                id: [lot.id]
            });
        });

        it('should reject if shipment repository rejects', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            OrderableResource.query.andReturn($q.reject());

            var rejected;
            stockCardSummaryRepositoryImpl.query(params)
                .catch(function() {
                    rejected = true;
                });
            $rootScope.$apply();

            expect(rejected).toBe(true);
            expect(OrderableResource.query).toHaveBeenCalled();
        });

        it('should reject if request was unsuccessful', function() {
            StockCardSummaryResource.query.andReturn($q.reject());

            var rejected;
            stockCardSummaryRepositoryImpl.query(params)
                .catch(function() {
                    rejected = true;
                });
            $rootScope.$apply();

            expect(rejected).toBe(true);
        });

        it('should reject if lot repository rejectes', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));
            lotService.query.andReturn($q.reject());

            var rejected;
            stockCardSummaryRepositoryImpl.query(params)
                .catch(function() {
                    rejected = true;
                });
            $rootScope.$apply();

            expect(rejected).toBe(true);
            expect(lotService.query).toHaveBeenCalled();
        });

        it('should not return stock cards with null stock on hand values in offline mode', function() {
            summariesPage.content[0].stockOnHand = null;
            this.offlineService.isOffline.andReturn(true);
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));

            var result;
            stockCardSummaryRepositoryImpl.query(params)
                .then(function(response) {
                    result = response;
                });

            $rootScope.$apply();

            expect(result.content.length).toEqual(1);
            expect(result.content[0].orderable).toEqual(orderables[3]);
        });

        it('should return all cards when includeInactive is true', function() {
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));

            params.includeInactive = 'true';

            var result;
            stockCardSummaryRepositoryImpl.query(params)
                .then(function(response) {
                    result = response;
                });

            $rootScope.$apply();

            expect(result).toEqual(summariesPage);
        });

        it('should return only active cards when includeInactive is false', function() {
            stockCardSummary1.canFulfillForMe[0].active = true;
            stockCardSummary1.canFulfillForMe[1].active = false;
            stockCardSummary1.canFulfillForMe[2].active = true;
            stockCardSummary2.canFulfillForMe[0].active = true;
            stockCardSummary2.canFulfillForMe[1].active = true;
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));

            params.includeInactive = 'false';

            var result;
            stockCardSummaryRepositoryImpl.query(params)
                .then(function(response) {
                    result = response;
                });

            $rootScope.$apply();

            expect(result.content.length).toEqual(2);
            expect(result.content[0].canFulfillForMe.length).toEqual(2);
            expect(result.content[1].canFulfillForMe.length).toEqual(2);
        });

        it('should drop products without an active card when includeInactive is false', function() {
            stockCardSummary1.canFulfillForMe.forEach(function(fulfill) {
                fulfill.active = false;
            });
            stockCardSummary2.canFulfillForMe.forEach(function(fulfill) {
                fulfill.active = true;
            });
            StockCardSummaryResource.query.andReturn($q.resolve(summariesPage));

            params.includeInactive = 'false';

            var result;
            stockCardSummaryRepositoryImpl.query(params)
                .then(function(response) {
                    result = response;
                });

            $rootScope.$apply();

            expect(result.content.length).toEqual(1);
            expect(result.content[0].orderable).toEqual(orderables[3]);
        });

    });

    afterEach(function() {
        $httpBackend.verifyNoOutstandingExpectation();
        $httpBackend.verifyNoOutstandingRequest();
    });

    function checkCanFulfillForMeEntry(entry, orderable, lot, stockCard, occurredDate, processedDate) {
        expect(entry.orderable).toEqual(orderable);
        expect(entry.lot).toEqual(lot);
        expect(entry.stockCard).toEqual(stockCard);
        expect(entry.occurredDate).toEqual(dateUtils.toDate(occurredDate));
        expect(entry.processedDate).toEqual(processedDate);
    }
});
