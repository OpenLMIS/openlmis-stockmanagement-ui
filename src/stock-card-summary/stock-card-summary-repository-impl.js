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

    /**
     * @ngdoc service
     * @name stock-card-summary.StockCardSummaryRepositoryImpl
     *
     * @description
     * Implementation of the StockCardSummary interface. Communicates with the REST API of the OpenLMIS server.
     */
    angular
        .module('stock-card-summary')
        .factory('StockCardSummaryRepositoryImpl', StockCardSummaryRepositoryImpl);

    StockCardSummaryRepositoryImpl.$inject = [
        'stockmanagementUrlFactory', 'lotService', 'OrderableResource', '$q', '$window',
        'accessTokenFactory', 'StockCardSummaryResource', 'dateUtils', 'offlineService',
        'currentUserService', 'localStorageService'
    ];

    function StockCardSummaryRepositoryImpl(stockmanagementUrlFactory, lotService, OrderableResource,
                                            $q, $window, accessTokenFactory, StockCardSummaryResource, dateUtils,
                                            offlineService, currentUserService, localStorageService) {

        var NARROWING_PARAMS = ['orderableId', 'asOfDate', 'orderableCode', 'orderableName', 'lotCode'];

        StockCardSummaryRepositoryImpl.prototype.query = query;
        StockCardSummaryRepositoryImpl.prototype.print = print;

        return StockCardSummaryRepositoryImpl;

        /**
         * @ngdoc method
         * @methodOf stock-card-summary.StockCardSummaryRepositoryImpl
         * @name StockCardSummaryRepositoryImpl
         * @constructor
         *
         * @description
         * Creates an instance of the StockCardSummaryRepositoryImpl class.
         */
        function StockCardSummaryRepositoryImpl() {
            this.orderableResource = new OrderableResource();
            this.resource = new StockCardSummaryResource();
        }

        /**
         * @ngdoc method
         * @methodOf stock-card-summary.StockCardSummaryRepositoryImpl
         * @name print
         *
         * @description
         * Opens window with Stock Card Summaries.
         *
         * @param {string} program  the program UUID the stock cards will be retrieved
         * @param {string} facility the facility UUID the stock cards will be retrieved
         * @param {boolean} showInDoses whether values are shown in doses (true) or packs (false)
         */
        function print(program, facility, showInDoses) {
            var sohPrintUrl = '/api/stockCardSummaries/print',
                params = 'program=' + program + '&' + 'facility=' + facility
                    + '&' + 'showInDoses=' + showInDoses;
            var locale = localStorageService.get('current_locale');
            if (locale) {
                params = params + '&' + 'lang=' + locale;
            }
            $window.open(accessTokenFactory.addAccessToken(
                stockmanagementUrlFactory(sohPrintUrl + '?' + params)
            ), '_blank');
        }

        /**
         * @ngdoc method
         * @methodOf stock-card-summary.StockCardSummaryRepositoryImpl
         * @name query
         *
         * @description
         * Retrieves a page of stock card summaries from the OpenLMIS server.
         * Communicates with the endpoint of the Stock Cards Summaries V2 REST API.
         *
         * @param  {Object}  params request query params
         * @return {Promise}        page of stock card summaries
         */
        function query(params) {
            var orderableResource = this.orderableResource;
            var resource = this.resource;

            return currentUserService.getUserInfo()
                .then(function(user) {
                    return resource.query(params, getDocId(params, user.id))
                        .then(function(stockCardSummariesPage) {
                            if (offlineService.isOffline()) {
                                stockCardSummariesPage.content = filterNonEmptyStockCardSummaries(
                                    stockCardSummariesPage
                                );
                            }

                            var lotIds = getLotIds(stockCardSummariesPage.content),
                                orderableIds = getOrderableIds(stockCardSummariesPage.content);

                            var promisses = [];

                            if (orderableIds.length > 0) {
                                promisses.push(orderableResource.query({
                                    id: orderableIds
                                }));
                            }

                            if (lotIds.length > 0) {
                                promisses.push(lotService.query({
                                    id: lotIds
                                }));
                            }

                            return $q.all(promisses)
                                .then(function(responses) {
                                    var orderablePage = responses[0] || [],
                                        lotPage = responses[1] || [];

                                    return combineResponses(stockCardSummariesPage, orderablePage.content,
                                        lotPage.content, params);
                                });
                        });
                });
        }

        // Online, an unpaged response replaces the cached document of its docId, and the full one
        // must stay for offline use, so a query that narrows the result is written apart from it.
        function getDocId(params, userId) {
            var docId = params.programId + '/' + params.facilityId + '/' + userId;

            if (offlineService.isOffline()) {
                return docId;
            }
            if (NARROWING_PARAMS.some(function(name) {
                return hasValue(params[name]);
            })) {
                return docId + '/narrowed';
            }
            if (params.nonEmptyOnly) {
                return docId + '/nonEmptyOnly';
            }
            return docId;
        }

        function hasValue(value) {
            return Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== '';
        }

        function combineResponses(stockCardSummariesPage, orderables, lots, params) {
            stockCardSummariesPage.content.forEach(function(summary) {
                summary.orderable = getObjectForReference(orderables, summary.orderable);

                summary.canFulfillForMe.forEach(function(fulfill) {
                    fulfill.orderable = getObjectForReference(orderables, fulfill.orderable);
                    fulfill.lot = getObjectForReference(lots, fulfill.lot);
                    fulfill.occurredDate = dateUtils.toDate(fulfill.occurredDate);

                    if (fulfill.lot && fulfill.lot.expirationDate) {
                        fulfill.lot.expirationDate = dateUtils.toDate(fulfill.lot.expirationDate);
                    }
                });
            });
            if (params.includeInactive) {
                stockCardSummariesPage.content = filterStockCardSummariesByActiveParam(
                    stockCardSummariesPage.content,
                    params.includeInactive === 'true'
                );
            }

            return stockCardSummariesPage;
        }

        function getLotIds(stockCardSummaries) {
            var ids = {};

            stockCardSummaries.forEach(function(summary) {
                summary.canFulfillForMe.forEach(function(fulfill) {
                    if (fulfill.lot) {
                        ids[fulfill.lot.id] = true;
                    }
                });
            });

            return Object.keys(ids);
        }

        function getOrderableIds(stockCardSummaries) {
            var ids = {};

            stockCardSummaries.forEach(function(summary) {
                ids[summary.orderable.id] = true;
                summary.canFulfillForMe.forEach(function(fulfill) {
                    if (fulfill.orderable) {
                        ids[fulfill.orderable.id] = true;
                    }
                });
            });

            return Object.keys(ids);
        }

        function getObjectForReference(objectList, reference) {
            if (reference) {
                return objectList.filter(function(object) {
                    return reference.id === object.id;
                })[0];
            }
            return null;
        }

        function filterNonEmptyStockCardSummaries(stockCardSummariesPage) {
            return stockCardSummariesPage.content.reduce(function(items, summary) {
                if (summary.stockOnHand !== null) {
                    items.push(summary);
                }
                return items;
            }, []);
        }
        /**
         * @param {StockCardSummary[]} stockCardSummariesPage
         * @param {Boolean} includeInactive
         * @return {StockCardSummary[]}
         */
        function filterStockCardSummariesByActiveParam(stockCardSummariesPage, includeInactive) {
            if (includeInactive) {
                return stockCardSummariesPage;
            }
            return _.filter(stockCardSummariesPage, function(summary) {
                summary.canFulfillForMe = _.filter(summary.canFulfillForMe, function(item) {
                    return item.active === true;
                });
                return summary.canFulfillForMe.length > 0;
            });
        }
    }
})();