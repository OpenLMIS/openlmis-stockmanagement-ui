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

(function() {

    'use strict';

    angular
        .module('stock-card-summary-list')
        .config(routes);

    routes.$inject = ['$stateProvider', 'STOCKMANAGEMENT_RIGHTS'];

    function routes($stateProvider, STOCKMANAGEMENT_RIGHTS) {
        $stateProvider.state('openlmis.stockmanagement.stockCardSummaries', {
            isOffline: true,
            url: '/stockCardSummaries'
                + '?facility&program&supervised&page&size&includeInactive'
                + '&productCode&productName&lotCode',
            label: 'stockCardSummaryList.stockOnHand',
            priority: 10,
            showInNavigation: true,
            views: {
                '@openlmis': {
                    controller: 'StockCardSummaryListController',
                    controllerAs: 'vm',
                    templateUrl: 'stock-card-summary-list/stock-card-summary-list.html'
                }
            },
            accessRights: [STOCKMANAGEMENT_RIGHTS.STOCK_CARDS_VIEW],
            resolve: {
                facilityProgramData: function(facilityProgramCacheService, offlineService, $q) {
                    if (offlineService.isOffline()) {
                        return facilityProgramCacheService
                            .loadData('openlmis.stockmanagement.stockCardSummaries');
                    }
                    return $q.resolve();
                },
                params: function($stateParams) {
                    var paramsCopy = angular.copy($stateParams);

                    paramsCopy.facilityId = $stateParams.facility;
                    paramsCopy.programId = $stateParams.program;
                    paramsCopy.includeInactive = $stateParams.includeInactive || 'false';

                    paramsCopy.orderableCode = $stateParams.productCode;
                    paramsCopy.orderableName = $stateParams.productName;
                    paramsCopy.lotCode = $stateParams.lotCode;

                    paramsCopy.nonEmptyOnly = true;

                    delete paramsCopy.facility;
                    delete paramsCopy.program;
                    delete paramsCopy.supervised;

                    return paramsCopy;
                },
                stockCardSummaries: function(paginationService, StockCardSummaryRepository,
                    StockCardSummaryRepositoryImpl, $stateParams, offlineService, params) {
                    if (offlineService.isOffline() && $stateParams.program) {
                        return paginationService.registerList(null, $stateParams, function() {
                            return new StockCardSummaryRepository(new StockCardSummaryRepositoryImpl())
                                .query(params)
                                .then(function(items) {
                                    return items.content;
                                });
                        });
                    }
                    return paginationService.registerUrl($stateParams, function(stateParams) {
                        if (stateParams.program) {
                            var repository = new StockCardSummaryRepository(new StockCardSummaryRepositoryImpl());

                            if (params.includeInactive === 'true') {
                                return repository.query(params);
                            }
                            return queryActiveOnly(repository, params, stateParams);
                        }
                        return undefined;
                    }, {
                        customPageParamName: 'page',
                        customSizeParamName: 'size',
                        paginationId: 'stockCardList'
                    });
                }
            }
        });
    }

    // Pages in the browser so the counts skip products without an active stock card.
    function queryActiveOnly(repository, params, stateParams) {
        var allParams = angular.copy(params),
            page = parseInt(stateParams.page, 10),
            size = parseInt(stateParams.size, 10);

        delete allParams.page;
        delete allParams.size;

        return repository.query(allParams)
            .then(function(summariesPage) {
                var summaries = summariesPage.content.filter(function(summary) {
                    return summary.canFulfillForMe.length > 0;
                });

                return {
                    content: summaries.slice(page * size, (page + 1) * size),
                    number: page,
                    size: size,
                    totalElements: summaries.length
                };
            });
    }
})();
