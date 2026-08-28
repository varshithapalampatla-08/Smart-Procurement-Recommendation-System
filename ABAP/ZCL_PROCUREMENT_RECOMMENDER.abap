*======================================================================*
* CLASS: ZCL_PROCUREMENT_RECOMMENDER                                  *
*======================================================================*
* PURPOSE: Rankings and evaluations for Sourcing Vendors               *
* ALGORITHM WEIGHTS:                                                    *
*   - 40% Price, 30% Delivery Reliability, 30% Quality Performance      *
*======================================================================*
CLASS zcl_procurement_recommender DEFINITION
  PUBLIC
  FINAL
  CREATE PUBLIC.

  PUBLIC SECTION.
    "------------------------------------------------------------------"
    " Structure to hold computed scores for each candidate supplier    "
    "------------------------------------------------------------------"
    TYPES:
      BEGIN OF ty_recommendation,
        lifnr            TYPE lifnr,          " Vendor Code (Unique ID)
        name1            TYPE name1,          " Vendor Name
        unit_price       TYPE netpr,          " Latest quoted price
        delivery_score   TYPE dec10_2,        " Delivery performance (30% weight)
        quality_score    TYPE dec10_2,        " Defect-free rate (30% weight)
        price_score      TYPE dec10_2,        " Price efficiency (40% weight)
        composite_score  TYPE dec10_2,        " Total weighted score
      END OF ty_recommendation.

    " Return table type definition
    TYPES tt_recommendations TYPE STANDARD TABLE OF ty_recommendation WITH EMPTY KEY.

    "------------------------------------------------------------------"
    " Public Sourcing Interface Method                                 "
    "------------------------------------------------------------------"
    METHODS get_recommendations
      IMPORTING
        iv_material_id  TYPE matnr            " Input Material Code
      EXPORTING
        et_recommends   TYPE tt_recommendations. " Ranked list of vendors

  PROTECTED SECTION.
  PRIVATE SECTION.
ENDCLASS.


CLASS zcl_procurement_recommender IMPLEMENTATION.

  METHOD get_recommendations.
    DATA: lv_min_price   TYPE netpr VALUE '999999.99'.

    CLEAR et_recommends.

    *------------------------------------------------------------------*
    * STEP 1: READ HISTORICAL DATA FROM THE DATABASE                   *
    *------------------------------------------------------------------*
    SELECT * FROM zpurch_hist
      INTO TABLE @DATA(lt_history)
      WHERE matnr = @iv_material_id.

    IF lt_history IS INITIAL.
      RETURN. " If no purchase records exist, abort execution
    ENDIF.

    *------------------------------------------------------------------*
    * STEP 2: LOAD ACTIVE VENDORS ASSOCIATED WITH HISTORICAL POs      *
    *------------------------------------------------------------------*
    SELECT lifnr, name1 FROM zvendors
      INTO TABLE @DATA(lt_vendors)
      FOR ALL ENTRIES IN @lt_history
      WHERE lifnr = @lt_history-lifnr
        AND status = 'Active'.

    *------------------------------------------------------------------*
    * STEP 3: FIND THE LOWEST PRICE OFFERED (Benchmark Baseline)       *
    *------------------------------------------------------------------*
    LOOP AT lt_history INTO DATA(ls_hist).
      IF ls_hist-netpr < lv_min_price AND ls_hist-netpr > 0.
        lv_min_price = ls_hist-netpr.
      ENDIF.
    ENDLOOP.

    *------------------------------------------------------------------*
    * STEP 4: CORE EVALUATION LOOP (Scoring Each Vendor)               *
    *------------------------------------------------------------------*
    LOOP AT lt_vendors INTO DATA(ls_vendor).
      DATA(ls_rec) = VALUE ty_recommendation(
        lifnr = ls_vendor-lifnr
        name1 = ls_vendor-name1
      ).

      DATA: lv_total_pos      TYPE i VALUE 0,
            lv_delayed_pos    TYPE i VALUE 0,
            lv_total_qty      TYPE menge VALUE 0,
            lv_returned_qty   TYPE menge VALUE 0,
            lv_latest_price   TYPE netpr VALUE 0.

      LOOP AT lt_history INTO ls_hist WHERE lifnr = ls_vendor-lifnr.
        lv_total_pos = lv_total_pos + 1.
        lv_total_qty = lv_total_qty + ls_hist-menge.
        lv_returned_qty = lv_returned_qty + ls_hist-return_qty.

        IF ls_hist-actual_days > ls_hist-promised_days.
          lv_delayed_pos = lv_delayed_pos + 1.
        ENDIF.
        lv_latest_price = ls_hist-netpr.
      ENDLOOP.

      IF lv_total_pos > 0.
        " --- A. Delivery reliability percentage computation (30%) ---
        DATA(lv_on_time_pct) = ( ( lv_total_pos - lv_delayed_pos ) * 100 ) / lv_total_pos.
        ls_rec-delivery_score = lv_on_time_pct.

        " --- B. Quality acceptance rate percentage computation (30%) ---
        IF lv_total_qty > 0.
          DATA(lv_reject_pct) = ( lv_returned_qty * 100 ) / lv_total_qty.
          ls_rec-quality_score = 100 - lv_reject_pct.
        ELSE.
          ls_rec-quality_score = 100.
        ENDIF.

        " --- C. Price index proportional offset calculation (40%) ---
        ls_rec-unit_price = lv_latest_price.
        IF lv_latest_price > 0.
          ls_rec-price_score = ( lv_min_price / lv_latest_price ) * 100.
        ELSE.
          ls_rec-price_score = 0.
        ENDIF.

        " --- D. Calculate final weighted sourcing score ---
        ls_rec-composite_score = ( ls_rec-price_score * '0.40' ) +
                                 ( ls_rec-delivery_score * '0.30' ) +
                                 ( ls_rec-quality_score * '0.30' ).

        APPEND ls_rec TO et_recommends.
      ENDIF.
    ENDLOOP.

    *------------------------------------------------------------------*
    * STEP 5: RANK AND SORT SUPPLIERS                                  *
    *------------------------------------------------------------------*
    SORT et_recommends BY composite_score DESCENDING.

  ENDMETHOD.
ENDCLASS.
