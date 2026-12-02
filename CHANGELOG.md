2.3.0-SNAPSHOT (WIP)
==================
Improvements:
* [OLMIS-8377](https://openlmis.atlassian.net/browse/OLMIS-8377): Adjustments and Issue ask for the stock card summaries of the products that have a stock card only (`nonEmptyOnly=true`), cached apart from the full summaries kept for offline use, and load product details for those products only instead of the whole program catalogue. Receive and Physical Inventory ask for orderable fulfills of commodity types only, and not at all when the program has none. For a program with 10 000 approved products this removes about 256 requests per page. Offline, Adjustments and Issue show the stock cached at login or at the last Receive or Physical Inventory visit, and for a program without commodity types Receive and Physical Inventory no longer need cached orderable fulfills.

Bug fixes:
* [OLMIS-8409](https://openlmis.atlassian.net/browse/OLMIS-8409): The Reverse Transaction view disables line items the server would refuse to cancel, for example movements recorded before cancellations were introduced or line items with a later physical inventory, and shows the reason in a popover on its checkbox. Submit is disabled when no line item can be reversed. The reasons come from the `cancellable` and `cancellationError` line item fields of stockmanagement; with an older stockmanagement only line items without a stock event line item id are disabled, and no reason is shown.
* [OLMIS-8424](https://openlmis.atlassian.net/browse/OLMIS-8424): Viewing or creating a shipment no longer replaces the stock card summaries cached for offline use at the supplying facility with the order's products only. A query narrowed by product, date, code, name or lot is cached apart from the full summaries. A document already overwritten is restored at the next login or online Receive or Physical Inventory visit.
* [OLMIS-8408](https://openlmis.atlassian.net/browse/OLMIS-8408): Physical inventory keeps a lot created during a failed save or submit, so it is no longer sent as 'no lot defined'.
* [OLMIS-8381](https://openlmis.atlassian.net/browse/OLMIS-8381): Saving a reason removes assignments before adding new ones, so changing an assignment's "Show reason" setting by removing it and adding it back is always saved, instead of sometimes keeping the old setting or losing the assignment.
* [OLMIS-8420](https://openlmis.atlassian.net/browse/OLMIS-8420): Stock on Hand hides inactive stock cards unless "Include inactive items" is ticked, also when the page is opened without the parameter in the URL or after submitting an adjustment or physical inventory.
* [OLMIS-8376](https://openlmis.atlassian.net/browse/OLMIS-8376): A physical inventory draft that was already submitted elsewhere is handled the same way on Submit, Save and Delete, on desktop and mobile: the user is told to start a new physical inventory and is taken back to the list, and the stale draft is removed from local storage. Opening the Physical Inventory list online also removes cached drafts the server no longer has, so they are no longer offered offline; if such a draft had unsaved changes, the user is told they were discarded. Other submit errors no longer discard the cached draft. Deleting a draft that was already deleted elsewhere tells the user so, removes the cached draft and returns to the list, instead of showing a generic server error.

2.2.0 / 2026-09-28
==================
Improvements:
* [OLMIS-8284](https://openlmis.atlassian.net/browse/OLMIS-8284): Barcode scanning - a confirmation modal for a new lot and for an expiry date mismatch.
* [OLMIS-8286](https://openlmis.atlassian.net/browse/OLMIS-8286): Physical inventory no longer creates a new lot for a user without the right, receive still may.
* [OLMIS-8310](https://openlmis.atlassian.net/browse/OLMIS-8310): Scan messages call the concept a lot, not a batch.
* [OLMIS-8311](https://openlmis.atlassian.net/browse/OLMIS-8311): A scan with a mismatched expiry date is refused instead of being accepted.
* [OLMIS-8115](https://openlmis.atlassian.net/browse/OLMIS-8115): Row errors stay hidden until the row is left.
* [SELV3-840](https://openlmis.atlassian.net/browse/SELV3-840): Adjustment submit validates the added items before asking for a signature.
* [SELV3-856](https://openlmis.atlassian.net/browse/SELV3-856): Adjustments show as their own type in the Transaction History and cannot be reversed, since the server rejects cancelling one.
* [OLMIS-8148](https://openlmis.atlassian.net/browse/OLMIS-8148): The Issue and Receive screens can be given a default reason per implementation, through the `defaultIssueReasonId` and `defaultReceiveReasonId` config keys. Where one is configured it is preselected on a newly added line item that has no reason carried over from the line before it, and the reason field becomes required on that screen; the reason comment stays optional and is still offered only for reasons that allow free text. A screen with no configured reason, which includes the reference distribution, behaves exactly as before. Note that preselecting a reason on Issue also arms the existing rejection of a quantity above the stock on hand, which until now only applied once a user picked a reason by hand.
* [OLMIS-8308](https://openlmis.atlassian.net/browse/OLMIS-8308): The Reverse Transaction view now asks for the stock on hand of only the products on the event being reversed, instead of every stock card summary of the facility and program.
* [OLMIS-8308](https://openlmis.atlassian.net/browse/OLMIS-8308): Stock card summaries now request each orderable and lot once when resolving their references, instead of repeating the same id for every lot of a product.
* [OLMIS-8236](https://openlmis.atlassian.net/browse/OLMIS-8236): Barcode scanning - GS1_SCANNING flag, support in issue, receive, adjustment, physical inventory views
* [SELV3-874](https://openlmis.atlassian.net/browse/SELV3-874): The Transaction History view now displays `reasonFreeText`, `sourceFreeText` and `destinationFreeText` of stock event lines.
* [SELV3-873](https://openlmis.atlassian.net/browse/SELV3-873): The Reverse button no longer depends on the parameter list being in the URL.
* [SELV3-869](https://openlmis.atlassian.net/browse/SELV3-869): The Reverse Transaction view now covers adjustments. Rows decide their own reversibility instead of the button being hidden for the whole ADJUSTMENT event type, the cancel reason dropdown is scoped to the kind of line being undone, and the projected stock on hand takes its sign from the countering reason type.
* [OLMIS-8176](https://openlmis.atlassian.net/browse/OLMIS-8176): Added a read-only Pack Size column showing product net content on stock management screens.
* [SELV3-868](https://openlmis.atlassian.net/browse/SELV3-868): Fixed the projected stock on hand on the Reverse Transaction view. Rows sharing a stock card now read as a running balance instead of repeating the same figure, and a selection that would take the stock on hand below zero is blocked with the offending row marked.
* [SELV3-866](https://openlmis.atlassian.net/browse/SELV3-866): Show the signature modal when submitting a manual adjustment, like issues and receives, so the signature is captured with the stock event. The signature stays optional.
* [SELV3-863](https://openlmis.atlassian.net/browse/SELV3-863): List manual adjustments in the Transaction History view by recording their ADJUSTMENT event origin, so they are filtered and shown like issues and receives.
* [SELV3-859](https://openlmis.atlassian.net/browse/SELV3-859): Added the Reverse Transaction view for cancelling selected issue/receive line items.
* [SELV3-860](https://openlmis.atlassian.net/browse/SELV3-860): Added "Reversing" and "Reversed by" cancellation cross-link columns, with clickable links to the related event, on the Stock on Hand bin card and the Transaction History detail views.
* [OLMIS-8179](https://openlmis.atlassian.net/browse/OLMIS-8179): Remove unit suffix from stock management column headers.
* [OLMIS-8198](https://openlmis.atlassian.net/browse/OLMIS-8198): Pass the selected quantity unit to stock card report print.
* [SELV3-842](https://openlmis.atlassian.net/browse/SELV3-842): Added Transaction History header, packs/doses support, reorder stockmanagement menu entries
* [SELV3-841](https://openlmis.atlassian.net/browse/SELV3-841): Added prompt to print the stock event report after submitting a stock issue or receive
* [OLMIS-8191](https://openlmis.atlassian.net/browse/OLMIS-8191): Wrap long source/destination and reason free-text in stock adjustment cells (editing) and on the Stock Card (read-only); the reason comment is now a textarea, and both free-text fields are capped to 255 characters with a live character counter.

* [OLMIS-8298](https://openlmis.atlassian.net/browse/OLMIS-8298): Specs written next to the React components (`*.spec.jsx`) now run in the karma suite and count as tests in SonarCloud, so the `.jsx` sources they exercise report real coverage.
* SonarCloud now receives JS unit-test coverage (lcov) so the quality gate reflects real coverage on new code.
* Feed sonar.projectVersion from project.properties so SonarCloud's New Code baseline tracks releases.

Bug fixes:
* [SELV3-866](https://openlmis.atlassian.net/browse/SELV3-866): Fix the line item date showing one day early in timezones behind UTC in the Transaction History detail and Reverse Transaction views, by converting occurredDate to a Date before formatting, the same way the lot expiry is handled.
* [OLMIS-8294](https://openlmis.atlassian.net/browse/OLMIS-8294): Pass sonar.projectVersion to the SonarCloud scanner through its args instead of appending it to sonar-project.properties during the build, so a missing trailing newline can no longer glue it onto the lcov report-path line and drop coverage to 0%.
* [OLMIS-8299](https://openlmis.atlassian.net/browse/OLMIS-8299): Fix "Internal application error" when filtering a Physical Inventory draft containing a lot with no expiration date.
* [OLMIS-8361](https://openlmis.atlassian.net/browse/OLMIS-8361): Leaving a line item row on the Issue, Receive, Adjustments and Unpack Kit screens now marks its empty or invalid fields, with the same checks as Submit. Before, an untouched row showed nothing until Submit. A newly added row that the user has not clicked or typed in yet is not checked. In packs mode an empty quantity is reported as required on leave and on Submit, instead of being turned into 0 packs.

* [OLMIS-8177](https://openlmis.atlassian.net/browse/OLMIS-8177): Unified the packs/doses validation indicators in Physical Inventory and Stock Adjustment - every invalid cell is now marked through the shared invalid directive and carries a message, and a submitted draft marks its errors again after switching pages. Clearing the adjustment date is caught as a missing value again, and the unaccounted quantity message no longer misspells "Unaccounted".

2.1.11 / 2026-06-09
==================
* [ODRC-24](https://openlmis.atlassian.net/browse/ODRC-24): Global header and translations implemented for native reports
* [SELV3-839](https://openlmis.atlassian.net/browse/SELV3-839): Update adjust-creation service for new issue/receive numbering
* [OLMIS-8131](https://openlmis.atlassian.net/browse/OLMIS-8131): Replaced Deactivate with Delete button for newly added products in Physical Inventory
* [SELV3-842](https://openlmis.atlassian.net/browse/SELV3-842): Added Transaction History view with filtering and a clickable document number link on the stock card

2.1.10 / 2026-02-05
=================
Improvements:
* Localization & translations update (FR, ES, PT)

2.1.9 / 2025-11-27
==================
Improvements:
* [OE-83](https://openlmis.atlassian.net/browse/OE-83): Design UI improvements Packs/Doses functionality in Stockmanagement and Requisition modules
* [OE-97](https://openlmis.atlassian.net/browse/OE-97): Added quantity-unit-toggle to Issue, Receive and Adjustments pages
* [OE-100](https://openlmis.atlassian.net/browse/OE-100): Added quantity-unit-toggle to Stock on Hand page
* [OE-101](https://openlmis.atlassian.net/browse/OE-101): Added quantity-unit-toggle to Stock Card page
* [OE-108](https://openlmis.atlassian.net/browse/OE-108): Added quantity-unit-input to Issue, Receive and Adjustments pages, code refactor after adding quantityUnitCalculateService service
* [OLMIS-8163](https://openlmis.atlassian.net/browse/OLMIS-8163): Included user details in stock card. 

2.1.8 / 2025-03-31
==================
* [OLMIS-8126](https://openlmis.atlassian.net/browse/OLMIS-8126): Fixed display of expiration date for lots 

2.1.7 / 2024-10-31
==================
Improvements:
* [OLMIS-7954](https://openlmis.atlassian.net/browse/OLMIS-7954): Added fixes to improve performance on login page
* [OLMIS-7991](https://openlmis.atlassian.net/browse/OLMIS-7991): Filtered out lots that not expired on Issue screeen
* [OLMIS-7993](https://openlmis.atlassian.net/browse/OLMIS-7993): Added stock card cache after opening the bin card
* [OIS-24](https://openlmis.atlassian.net/browse/OIS-24): Adjusted all components styles to support RTL

New functionalities that are backwards-compatible:
* [OLMIS-7987](https://openlmis.atlassian.net/browse/OLMIS-7987): Move Submit Requisitionless Orders functionalities from Angola to Core instance

Bug fixes:
* [OLMIS-7748](https://openlmis.atlassian.net/browse/OLMIS-7748): Fix filtering 'includeInactive' on the Physical Inventory page
* [OLMIS-7776](https://openlmis.atlassian.net/browse/OLMIS-7776): Fix issues with saving lots on Physical Inventory page

2.1.6 / 2023-11-07
==================

2.1.5 / 2023-06-26
==================
Bug fixes:
* [OLMIS-7772](https://openlmis.atlassian.net/browse/OLMIS-7772): Fix issues with new Chrome popover functionality

2.1.4 / 2023-04-05
==================
mobile app
* [OLMIS-7654](https://openlmis.atlassian.net/browse/OLMIS-7654): Create template page for program/facility selection - mobile app
* [OLMIS-7655](https://openlmis.atlassian.net/browse/OLMIS-7655): Enable selecting program and facility on program/facility selection page - mobile app
* [OLMIS-7656](https://openlmis.atlassian.net/browse/OLMIS-7656): Implement searching functionality in Stock on Hand - mobile app
* [OLMIS-7657](https://openlmis.atlassian.net/browse/OLMIS-7657): Add table to mobile Stock on Hand page
* [OLMIS-7658](https://openlmis.atlassian.net/browse/OLMIS-7658): Implement filter on mobile Stock on Hand page
* [OLMIS-7660](https://openlmis.atlassian.net/browse/OLMIS-7660): Add Bin Card on mobile Stock on Hand page

2.1.3 / 2022-10-07
==================

New functionality that are backwards-compatible:
* [OLMIS-7373](https://openlmis.atlassian.net/browse/OLMIS-7373): Add filtering by product code, name and lot code on Stock on Hand page

Bug fixes:
* [OLMIS-7579](https://openlmis.atlassian.net/browse/OLMIS-7579): Fixed issue with moving into next screen when current stock = 0 - mobile app
* [OLMIS-7583](https://openlmis.atlassian.net/browse/OLMIS-7583): Fixed 'quantity field is incorrectly recalculated after the reason is removed' - mobile app
* [OLMIS-7574](https://openlmis.atlassian.net/browse/OLMIS-7574): Fixed wrong stock card calculations by adding unaccounted quantity validation
* [OLMIS-7581](https://openlmis.atlassian.net/browse/OLMIS-7581): Fixed wrong order of displaying products after adding a new one in Physical Inventory - mobile app
* [OLMIS-7582](https://openlmis.atlassian.net/browse/OLMIS-7582): fixed getStockAdjustment function when there is no draft in Physical Inventory - mobile app
* [OLMIS-7599](https://openlmis.atlassian.net/browse/OLMIS-7599): fixed refreshing the app - mobile app
* [OLMIS-7593](https://openlmis.atlassian.net/browse/OLMIS-7593): fixed issue with saving the Unaccounted Quantity field in draft
* [OLMIS-7608](https://openlmis.atlassian.net/browse/OLMIS-7608): Fixed wrong error displaying when making receives and updating physical inventory
* [OLMIS-7594](https://openlmis.atlassian.net/browse/OLMIS-7594): Fixed issue with adding same lot codes for different products in one physical inventory draft

Improvements:
* [OLMIS-7588](https://openlmis.atlassian.net/browse/OLMIS-7588): Physical Inventory validation for unaccounted quantity - mobile app
* [OLMIS-7629](https://openlmis.atlassian.net/browse/OLMIS-7629): loading Physical Inventory performance improved

2.1.2 / 2022-04-21
==================

Bug fixes:
* [OLMIS-7387](https://openlmis.atlassian.net/browse/OLMIS-7387): Add pagination params to source-destination service to obtain all assignments
* [OLMIS-7527](https://openlmis.atlassian.net/browse/OLMIS-7527): Fix products added in Physical Inventory has inactive status
* [OLMIS-7464](https://openlmis.atlassian.net/browse/OLMIS-7464): Don't display "Deactivate" button for new products added to physical inventory
* [OLMIS-7560](https://openlmis.atlassian.net/browse/OLMIS-7560): Don't activate already deactivated products after adding new item to inventory draft
* [OLMIS-7558](https://openlmis.atlassian.net/browse/OLMIS-7558): Fix inactive lots validation on Physical Inventory page.

Improvements:
* [OLMIS-7430](https://openlmis.atlassian.net/browse/OLMIS-7430): Add logic to  filter all inactive and active items on physical inventory and stock on hand pages
* [OLMIS-7434](https://openlmis.atlassian.net/browse/OLMIS-7434): Remove items from physical inventory
* [OLMIS-7433](https://openlmis.atlassian.net/browse/OLMIS-7433): Add logic to show only active stock cards
* [OLMIS-7471](https://openlmis.atlassian.net/browse/OLMIS-7471): Change terminology in button and messages from 'hide' to 'deactivate'
* [OLMIS-7467](https://openlmis.atlassian.net/browse/OLMIS-7467): Move React base fields components to ui-components
* [OLMIS-7463](https://openlmis.atlassian.net/browse/OLMIS-7463): Change filter on physical inventory for active/inactive items to checkbox
* [OLMIS-7458](https://openlmis.atlassian.net/browse/OLMIS-7458): Add new lots in receive and physical inventory screens

2.1.0 / 2021-10-28
==================

New functionality that are backwards-compatible:
* [OLMIS-7322](https://openlmis.atlassian.net/browse/OLMIS-7322): Add React main component for physical inventory mobile app.
* [OLMIS-7380](https://openlmis.atlassian.net/browse/OLMIS-7380): Add main layout component for mobile physical inventory process.
* [OLMIS-7379](https://openlmis.atlassian.net/browse/OLMIS-7379): Add page to choose program to start physical inventory.
* [OLMIS-7382](https://openlmis.atlassian.net/browse/OLMIS-7382): Add page for products addition.
* [OLMIS-7384](https://openlmis.atlassian.net/browse/OLMIS-7384): Add confirmation dialog to react mobile app
* [OLMIS-7315](https://openlmis.atlassian.net/browse/OLMIS-7315): Fix navigation on mobile
* [OLMIS-7381](https://openlmis.atlassian.net/browse/OLMIS-7381): Add react form for physical inventory.
* [OLMIS-7383](https://openlmis.atlassian.net/browse/OLMIS-7383): Add possibility to delete physical inventory draft on mobile application

Bug fixes:
* [OLMIS-7291](https://openlmis.atlassian.net/browse/OLMIS-7291): Fixed issue with missing data after changing page on the Issue/Receive/Adjustment screen.
* [OLMIS-7369](https://openlmis.atlassian.net/browse/OLMIS-7369): Fixed issue with orderables and valid sources not being persisted in state in Issue/Receive/Adjustment creation.
* [OLMIS-7412](https://openlmis.atlassian.net/browse/OLMIS-7412): Fixed issue with clicking the previous button after changing mode from offline to online

Improvements:
* [OLMIS-7298](https://openlmis.atlassian.net/browse/OLMIS-7298): Modified returned data because of added page and size parameters for /validSources and /validDestinations endpoints.
* [OLMIS-7323](https://openlmis.atlassian.net/browse/OLMIS-7323): Make Physical Inventory list page responsive with standard breakpoints
* [OLMIS-7318](https://openlmis.atlassian.net/browse/OLMIS-7318): Added the ability to hide unnecessary modules on mobile.
* [OLMIS-7314](https://openlmis.atlassian.net/browse/OLMIS-7314): Update scss files to enable webpack build.
* [OLMIS-7412](https://openlmis.atlassian.net/browse/OLMIS-7412): Add possibility to create draft offline on mobile app.
* [OLMIS-7412](https://openlmis.atlassian.net/browse/OLMIS-7412): Improve program and lot formatting on mobile app.

2.0.9 / 2021-05-27
==================

New functionality that are backwards-compatible:
* [OLMIS-7165](https://openlmis.atlassian.net/browse/OLMIS-7165): Added the ability to cache valid sources, valid reasons, valid destinations and stock card summaries in local storage.
* [OLMIS-7176](https://openlmis.atlassian.net/browse/OLMIS-7176): Adjustment, Receive and Issue page should be available in offline mode.
* [OLMIS-7164](https://openlmis.atlassian.net/browse/OLMIS-7164): Added ability to save Adjustments/Receive/Issue in local storage.
* [OLMIS-7173](https://openlmis.atlassian.net/browse/OLMIS-7173): Added offline alert and notifications.
* [OLMIS-7204](https://openlmis.atlassian.net/browse/OLMIS-7204): Made Stock on Hand screen available offline.
* [OLMIS-7197](https://openlmis.atlassian.net/browse/OLMIS-7197): Refreshed pending offline events indicator after saving a new stock event.
* [OLMIS-7198](https://openlmis.atlassian.net/browse/OLMIS-7198): Added the possibility to redirect to Pending Operations screen from pending offline events link.
* [OLMIS-7181](https://openlmis.atlassian.net/browse/OLMIS-7181): Made Stock Card Summaries cache user-specific.
* [OLMIS-7205](https://openlmis.atlassian.net/browse/OLMIS-7205): Synchronized offline events after logging and switching from offline to online.
* [OLMIS-7221](https://openlmis.atlassian.net/browse/OLMIS-7221): Added saving of stock event synchronization errors in local storage.
* [OLMIS-7207](https://openlmis.atlassian.net/browse/OLMIS-7207): Refreshed offline events indicator after sync error.

Bug fixes:
* [OLMIS-7220](https://openlmis.atlassian.net/browse/OLMIS-7220): Added call to facilityProgramCacheService in the routes.
* [OLMIS-7228](https://openlmis.atlassian.net/browse/OLMIS-7228): Added an alert error when reasons, sources, or destinations were not found in local storage.
* [OLMIS-6813](https://openlmis.atlassian.net/browse/OLMIS-6813): Displaying products with SoH equal 0 on the Adjustments screen.
* [OLMIS-7246](https://openlmis.atlassian.net/browse/OLMIS-7246): Fixed issue with missing pagination in Stock on Hand table.
* [OLMIS-7259](https://openlmis.atlassian.net/browse/OLMIS-7259): Fixed issue with missing pagination in Stock on Hand table in offline mode.

Improvements:
* Updated dev-ui version to 9.0.2.
* Updated ui-components version to 7.2.5.
* Updated auth-ui version to 6.2.6.
* Updated ui-layout version to 5.1.9.
* Updated referencedata-ui version to 5.6.5.

2.0.8 / 2020-11-17
==================

New functionality that are backwards-compatible:
* [OLMIS-6900](https://openlmis.atlassian.net/browse/OLMIS-6900): Added the ability to open localy saved drafts and valid reasons.
* [OLMIS-6897](https://openlmis.atlassian.net/browse/OLMIS-6897): Added the ability to cache physical inventory drafts and valid reasons in local storage.
* [OLMIS-6901](https://openlmis.atlassian.net/browse/OLMIS-6901): Added the ability to cache orderables, lots and orderableFulfills in local storage after going to the Physical Inventory page.
* [OLMIS-6896](https://openlmis.atlassian.net/browse/OLMIS-6896): Added ability to display locally saved drafts in Physical Inventory.
* [OLMIS-6898](https://openlmis.atlassian.net/browse/OLMIS-6898): Added auto-saving draft on Physical Inventory screen.
* [OLMIS-6899](https://openlmis.atlassian.net/browse/OLMIS-6899): Updated physical inventory submit to display error message returned from backend.
* [OLMIS-6920](https://openlmis.atlassian.net/browse/OLMIS-6920): Fixed issue with opening Physical Inventory with trade item products.

Bug fixes:
* [OLMIS-6925](https://openlmis.atlassian.net/browse/OLMIS-6925): Reloaded the physical inventory list after changing offline / online state.
* [OLMIS-6927](https://openlmis.atlassian.net/browse/OLMIS-6927): Added changing the draft status before entering the Physical Inventory draft page.
* [OLMIS-6953](https://openlmis.atlassian.net/browse/OLMIS-6953): Improved performance of adding products to a Physical Inventory.
* [OLMIS-6984](https://openlmis.atlassian.net/browse/OLMIS-6984): Fixed saving Physical Inventory to local storage in online mode.


Improvements:
* Updated ui-components version to 7.2.4.
* Updated auth-ui version to 6.2.5.
* Updated ui-layout version to 5.1.8.
* Updated referencedata-ui version to 5.6.4.

2.0.7 / 2020-05-12
==================

Improvements:
* Updated ui-components version to 7.2.3.
* Updated auth-ui version to 6.2.4.
* Updated ui-layout version to 5.1.7.
* Updated referencedata-ui version to 5.6.3.

2.0.6 / 2020-04-14
==================

Improvements:
* [OLMIS-6724](https://openlmis.atlassian.net/browse/OLMIS-6724): Updated autosaving physical inventory to avoid calling backend on every page change.
* [OLMIS-5406](https://openlmis.atlassian.net/browse/OLMIS-5406): Improved performance of Stock Management > Physical inventory screen.

Bug fixes:
* [OLMIS-6511](https://openlmis.atlassian.net/browse/OLMIS-6511): Fixed displaying lot expiration date and stock card occurred date on stockmanagement screens.
* [OLMIS-6132](https://openlmis.atlassian.net/browse/OLMIS-6132): Fixed pagination issue on Stock Card view screen.
* [OLMIS-6747](https://openlmis.atlassian.net/browse/OLMIS-6747): Fixed filtering on the Unpack screen.
* [OLMIS-6752](https://openlmis.atlassian.net/browse/OLMIS-6752): Fixed filtering date on stock management screens.

2.0.5 / 2019-12-19
==================

Improvements:
* [OLMIS-6618](https://openlmis.atlassian.net/browse/OLMIS-6618): Added quantity validation for DEBIT reason.

Bug fixes:
* [OLMIS-6299](https://openlmis.atlassian.net/browse/OLMIS-6299): Fixed "Add" button going beyond the Reason Add modal.
* [OLMIS-6670](https://openlmis.atlassian.net/browse/OLMIS-6670): Fixed issue with making Physical Inventory when there is more than one page with products:
    * Added autosaving of physical inventory on page change

2.0.4 / 2019-10-17
==================

Improvements:
* [OLMIS-6556](https://openlmis.atlassian.net/browse/OLMIS-6556): Add support for limiting sources and destinations.
* [OLMIS-6596](https://openlmis.atlassian.net/browse/OLMIS-6596): Reasons dropdown will no longer show on the Unpack kit screen.

2.0.3 / 2019-05-27
==================

Improvements:
* [OLMIS-6113](https://openlmis.atlassian.net/browse/OLMIS-6113): Create UI for kit unpacking in stock management

Bug fixes:
* [OLMIS-6330](https://openlmis.atlassian.net/browse/OLMIS-6330): fixed trigerring reference-ui build.

2.0.2 / 2018-12-12
==================

Improvements:
* [OLMIS-5409](https://openlmis.atlassian.net/browse/OLMIS-5409): Updated ui-components to version 7.0.0.
* [OLMIS-3696](https://openlmis.atlassian.net/browse/OLMIS-3696): Added dependency and development dependency locking.
* [OLMIS-5438](https://openlmis.atlassian.net/browse/OLMIS-5438): Categorize orderables under respective product category in physical inventory page

2.0.1 / 2018-10-01
==================

Improvements:
* [OLMIS-5235](https://openlmis.atlassian.net/browse/OLMIS-5235): Reworked current user home facility caching to use loginService hook instead of a decorator.

2.0.0 / 2018-08-16
==================

Breaking changes:
* [OLMIS-4623](https://openlmis.atlassian.net/browse/OLMIS-4623): Renamed admin-reason-modal module to admin-reason-add and made it a state

New functionality that are backwards-compatible:
* [OLMIS-4623](https://openlmis.atlassian.net/browse/OLMIS-4623): Added the ability to add/select tags when creating new reason
* [OLMIS-4622](https://openlmis.atlassian.net/browse/OLMIS-4622): Added the ability to edit reasons
* [OLMIS-4788](https://openlmis.atlassian.net/browse/OLMIS-4788): Added text explanation for adding reason tags

Bug fixes:
* [OLMIS-4089](https://openlmis.atlassian.net/browse/OLMIS-4089): Programs not supported by the users home facility will no longer show on the Receive, Adjustment, Issue and Physical Inventory screens
* [OLMIS-4757](https://openlmis.atlassian.net/browse/OLMIS-4757): Fixed URI too long error when trying to make an adjustment
* [OLMIS-4933](https://openlmis.atlassian.net/browse/OLMIS-4933): Fixed submitting physical inventory when with today's date.
* [OLMIS-4404](https://openlmis.atlassian.net/browse/OLMIS-4404): Stock on Hand View will no longer show empty summaries.
* [OLMIS-5945](https://openlmis.atlassian.net/browse/OLMIS-5945): Fix updating adjustment reason failure.

Improvements:
* [OLMIS-4742](https://openlmis.atlassian.net/browse/OLMIS-4742): Added Jenkinsfile.
* [OLMIS-3193](https://openlmis.atlassian.net/browse/OLMIS-3193): Arrangement of menu items with logical flow
* [OLMIS-4795](https://openlmis.atlassian.net/browse/OLMIS-4795): Updated dev-ui to version 8.
* [OLMIS-4813](https://openlmis.atlassian.net/browse/OLMIS-4813): Updated datepickers to use the new syntax.
* [OLMIS-4813](https://openlmis.atlassian.net/browse/OLMIS-4813): Updated ui-components to version 6.0.0.

1.1.0 / 2018-04-24
==================

New functionality that are backwards-compatible:
* [OLMIS-3108:](https://openlmis.atlassian.net/browse/OLMIS-3108) Updated to use dev-ui v7 transifex build process
* [OLMIS-685:](https://openlmis.atlassian.net/browse/OLMIS-685) Added the ability to search valid reason assignment by reason type

Improvements:
* [OLMIS-3876](https://openlmis.atlassian.net/browse/OLMIS-3876): Split fliter and navigation froms in Stock on Hand page
* [OLMIS-3027](https://openlmis.atlassian.net/browse/OLMIS-3027): VVM status only shows when there are orderables with VVM status configured
* [OLMIS-3921](https://openlmis.atlassian.net/browse/OLMIS-3921): Remove validations from the Physical Inventory view to allow for unaccounted quantities
  * Added a visual indication of the unaccounted quantity so the user understands.
  * On stock card view, changed "Reason" Overstock/Understock/Balance adjustment to "Physical Inventory".
* [OLMIS-4118](https://openlmis.atlassian.net/browse/OLMIS-4118): Show display unit for Dispensable
* [OLMIS-4143](https://openlmis.atlassian.net/browse/OLMIS-4143): Display labels inline.

Bug fixes:
* [OLMIS-3562](https://openlmis.atlassian.net/browse/OLMIS-3562): Added missing facility-program-cache registration.
* [OLMIS-3295](https://openlmis.atlassian.net/browse/OLMIS-3295): Updated stock event structure to match new stock management API
* [OLMIS-3769](https://openlmis.atlassian.net/browse/OLMIS-3769): Added missed facilityId and programId to the stock event.
* [OLMIS-3769](https://openlmis.atlassian.net/browse/OLMIS-3769): Fix Stock on Hand calculations for Physical Inventory adjustments on Stock Card view
* [OLMIS-4142](https://openlmis.atlassian.net/browse/OLMIS-4142): Fixed stock adjustments did not allow adding more than one product
* [OLMIS-4410](https://openlmis.atlassian.net/browse/OLMIS-4410): Adjusted the add reason modal to the new API
* [OLMIS-4541](https://openlmis.atlassian.net/browse/OLMIS-4541): Made error behavior on the Adjustment screen consistent

1.0.1 / 2017-11-09
==================

New functionality that are backwards-compatible:
* [OLMIS-2732](https://openlmis.atlassian.net/browse/OLMIS-2732): Print submitted physical inventory

Improvements:
* [OLMIS-3246](https://openlmis.atlassian.net/browse/OLMIS-3246): Added 'show' field to reason assignments
* [OLMIS-4097](https://openlmis.atlassian.net/browse/OLMIS-4097): Reworked facility-program select component to use cached rograms, minimal facilities and permission strings.
* Updated dev-ui version to 6.

1.0.0 / 2017-09-01
==================

* Released openlmis-stockmanagement-ui 1.0.0 as part of openlmis-ref-distro 3.2.0.
 * This was the first stable release of openlmis-stockmanagement-ui.
