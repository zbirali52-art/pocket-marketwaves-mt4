//+------------------------------------------------------------------+
//|                                         MarketWaves_Fractals.mq4 |
//|                               Copyright 2026, Market Waves Pro   |
//+------------------------------------------------------------------+
#property copyright "Market Waves Pro"
#property link      ""
#property version   "1.20"
#property strict
#property indicator_chart_window
#property indicator_buffers 8

// Indicator plot colors
#property indicator_color1 clrLime        // HMA Bullish
#property indicator_color2 clrDarkOrchid  // HMA Bearish
#property indicator_color3 clrPurple      // Upper Outer Band
#property indicator_color4 clrDarkViolet  // Upper Inner Band
#property indicator_color5 clrForestGreen // Lower Inner Band
#property indicator_color6 clrDarkGreen   // Lower Outer Band
#property indicator_color7 clrLime        // BUY Arrow
#property indicator_color8 clrRed         // SELL Arrow

#property indicator_width1 3
#property indicator_width2 3
#property indicator_width3 1
#property indicator_width4 1
#property indicator_width5 1
#property indicator_width6 1
#property indicator_width7 2
#property indicator_width8 2

//--- Inputs
input string             _hdr1              = "=== TREND MAGNET (HMA) ===";
input int                TrendMagnetLength  = 50;           // HMA Period
input string             _hdr2              = "=== VOLTEX BANDS ===";
input bool               ShowBands          = true;         // Display Voltex Bands
input int                BandLength         = 20;           // Bands Length
input double             DevOuter           = 2.0;          // Outer Ribbon Deviation
input double             DevInner           = 1.0;          // Inner Ribbon Deviation
input string             _hdr3              = "=== WILLIAMS FRACTALS ===";
input int                FractalPeriod      = 2;            // Fractal Period (n)
input string             _hdr4              = "=== BAR CLOSE COUNTDOWN ===";
input bool               ShowCountdown      = true;         // Show Bar Close Countdown Timer
input color              CountdownColor     = clrYellow;    // Countdown Timer Color
input int                CountdownFontSize  = 16;           // Countdown Font Size
input ENUM_BASE_CORNER   CountdownCorner    = CORNER_RIGHT_UPPER; // 0=TopLeft, 1=TopRight, 2=BottomLeft, 3=BottomRight
input int                CountdownXDist     = 180;          // X Distance from corner
input int                CountdownYDist     = 40;           // Y Distance from corner
input string             _hdr5              = "=== ALERTS ===";
input bool               EnableAlerts       = true;         // Popup and Audio Alerts
input bool               SendPushAlerts     = false;        // Push Notifications to Mobile

//--- Indicator Buffers
double BufferHmaBull[];
double BufferHmaBear[];
double BufferUpperOuter[];
double BufferUpperInner[];
double BufferLowerInner[];
double BufferLowerOuter[];
double BufferBuy[];
double BufferSell[];

// Internal calculation buffers
double HmaRaw[];
double DiffBuffer[];

datetime lastAlertTime = 0;
const string TIMER_OBJ = "MW_BarTimerLabel";

//+------------------------------------------------------------------+
//| Custom indicator initialization function                         |
//+------------------------------------------------------------------+
int OnInit()
{
   SetIndexBuffer(0, BufferHmaBull);
   SetIndexStyle(0, DRAW_LINE, STYLE_SOLID, 3, clrLime);
   SetIndexLabel(0, "Trend Magnet Bullish");

   SetIndexBuffer(1, BufferHmaBear);
   SetIndexStyle(1, DRAW_LINE, STYLE_SOLID, 3, clrDarkOrchid);
   SetIndexLabel(1, "Trend Magnet Bearish");

   SetIndexBuffer(2, BufferUpperOuter);
   SetIndexStyle(2, DRAW_LINE, STYLE_DOT, 1, clrPurple);
   SetIndexLabel(2, "Upper Outer Band");

   SetIndexBuffer(3, BufferUpperInner);
   SetIndexStyle(3, DRAW_LINE, STYLE_SOLID, 1, clrDarkViolet);
   SetIndexLabel(3, "Upper Inner Band");

   SetIndexBuffer(4, BufferLowerInner);
   SetIndexStyle(4, DRAW_LINE, STYLE_SOLID, 1, clrForestGreen);
   SetIndexLabel(4, "Lower Inner Band");

   SetIndexBuffer(5, BufferLowerOuter);
   SetIndexStyle(5, DRAW_LINE, STYLE_DOT, 1, clrDarkGreen);
   SetIndexLabel(5, "Lower Outer Band");

   SetIndexBuffer(6, BufferBuy);
   SetIndexStyle(6, DRAW_ARROW, STYLE_SOLID, 2, clrLime);
   SetIndexArrow(6, 233); // Wingdings Up Arrow
   SetIndexLabel(6, "BUY Signal");

   SetIndexBuffer(7, BufferSell);
   SetIndexStyle(7, DRAW_ARROW, STYLE_SOLID, 2, clrRed);
   SetIndexArrow(7, 234); // Wingdings Down Arrow
   SetIndexLabel(7, "SELL Signal");

   IndicatorShortName("Market Waves Fractals + Timer");

   if(ShowCountdown)
   {
      EventSetTimer(1); // 1-second real-time timer
      UpdateCountdown();
   }

   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Custom indicator deinitialization function                       |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   ObjectDelete(0, TIMER_OBJ);
   ChartRedraw(0);
}

//+------------------------------------------------------------------+
//| Helper to calculate Linear Weighted Moving Average (LWMA/WMA)     |
//+------------------------------------------------------------------+
double CalcWMA(const double &arr[], int period, int shift, int total)
{
   if(shift + period > total) return(0.0);
   double sum = 0.0;
   double weightSum = 0.0;
   for(int k = 0; k < period; k++)
   {
      double weight = period - k;
      sum += arr[shift + k] * weight;
      weightSum += weight;
   }
   return(weightSum > 0.0 ? (sum / weightSum) : 0.0);
}

//+------------------------------------------------------------------+
//| Update Bar Close Countdown Display                               |
//+------------------------------------------------------------------+
void UpdateCountdown()
{
   if(!ShowCountdown) return;

   int periodSeconds = Period() * 60;
   if(periodSeconds <= 0) periodSeconds = 60;

   // Use local PC time so timer ticks continuously even if server ticks are idle
   datetime localNow = TimeLocal();
   int secondsIntoPeriod = (int)(localNow % periodSeconds);
   int remaining = periodSeconds - secondsIntoPeriod;
   if(remaining >= periodSeconds) remaining = 0;

   int mins = remaining / 60;
   int secs = remaining % 60;
   string text = StringFormat("Time Remaining: %02d:%02d", mins, secs);

   if(ObjectFind(0, TIMER_OBJ) < 0)
   {
      ObjectCreate(0, TIMER_OBJ, OBJ_LABEL, 0, 0, 0);
      ObjectSetInteger(0, TIMER_OBJ, OBJPROP_CORNER, CountdownCorner);
      ObjectSetInteger(0, TIMER_OBJ, OBJPROP_XDISTANCE, CountdownXDist);
      ObjectSetInteger(0, TIMER_OBJ, OBJPROP_YDISTANCE, CountdownYDist);
      ObjectSetInteger(0, TIMER_OBJ, OBJPROP_FONTSIZE, CountdownFontSize);
      ObjectSetString(0, TIMER_OBJ, OBJPROP_FONT, "Arial Black");
      ObjectSetInteger(0, TIMER_OBJ, OBJPROP_COLOR, CountdownColor);
      ObjectSetInteger(0, TIMER_OBJ, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, TIMER_OBJ, OBJPROP_HIDDEN, true);
   }

   ObjectSetString(0, TIMER_OBJ, OBJPROP_TEXT, text);
   ChartRedraw(0); // Crucial for instant visual update without waiting for server tick
}

//+------------------------------------------------------------------+
//| Timer event handler (Fires every 1 second)                       |
//+------------------------------------------------------------------+
void OnTimer()
{
   UpdateCountdown();
}

//+------------------------------------------------------------------+
//| Custom indicator iteration function                              |
//+------------------------------------------------------------------+
int OnCalculate(const int rates_total,
                const int prev_calculated,
                const datetime &time[],
                const double &open[],
                const double &high[],
                const double &low[],
                const double &close[],
                const long &tick_volume[],
                const long &volume[],
                const int &spread[])
{
   if(rates_total < TrendMagnetLength + 20) return(0);

   int limit = rates_total - prev_calculated;
   if(limit > 1) limit = rates_total - TrendMagnetLength - 10;

   int halfLength = TrendMagnetLength / 2;
   int sqrtLength = (int)MathRound(MathSqrt(TrendMagnetLength));
   if(halfLength < 1) halfLength = 1;
   if(sqrtLength < 1) sqrtLength = 1;

   ArrayResize(DiffBuffer, rates_total);
   ArrayResize(HmaRaw, rates_total);

   // 1. Calculate intermediate WMA differences: 2 * WMA(n/2) - WMA(n)
   for(int i = limit; i >= 0; i--)
   {
      double wmaHalf = iMA(NULL, 0, halfLength, 0, MODE_LWMA, PRICE_CLOSE, i);
      double wmaFull = iMA(NULL, 0, TrendMagnetLength, 0, MODE_LWMA, PRICE_CLOSE, i);
      DiffBuffer[i]  = 2.0 * wmaHalf - wmaFull;
   }

   // 2. Calculate Final HMA = WMA(DiffBuffer, sqrtLength)
   for(int i = limit; i >= 0; i--)
   {
      HmaRaw[i] = CalcWMA(DiffBuffer, sqrtLength, i, rates_total);

      // Color transitions
      if(HmaRaw[i] > HmaRaw[i + 1])
      {
         BufferHmaBull[i] = HmaRaw[i];
         BufferHmaBear[i] = EMPTY_VALUE;
         if(HmaRaw[i + 1] <= HmaRaw[i + 2]) BufferHmaBull[i + 1] = HmaRaw[i + 1];
      }
      else
      {
         BufferHmaBear[i] = HmaRaw[i];
         BufferHmaBull[i] = EMPTY_VALUE;
         if(HmaRaw[i + 1] > HmaRaw[i + 2]) BufferHmaBear[i + 1] = HmaRaw[i + 1];
      }

      // 3. Voltex Bands
      if(ShowBands)
      {
         double basis = iMA(NULL, 0, BandLength, 0, MODE_SMA, PRICE_CLOSE, i);
         double stdev = iStdDev(NULL, 0, BandLength, 0, MODE_SMA, PRICE_CLOSE, i);

         BufferUpperOuter[i] = basis + (stdev * DevOuter);
         BufferUpperInner[i] = basis + (stdev * DevInner);
         BufferLowerInner[i] = basis - (stdev * DevInner);
         BufferLowerOuter[i] = basis - (stdev * DevOuter);
      }
      else
      {
         BufferUpperOuter[i] = EMPTY_VALUE;
         BufferUpperInner[i] = EMPTY_VALUE;
         BufferLowerInner[i] = EMPTY_VALUE;
         BufferLowerOuter[i] = EMPTY_VALUE;
      }

      BufferBuy[i]  = EMPTY_VALUE;
      BufferSell[i] = EMPTY_VALUE;
   }

   // 4. Williams Fractals & Reversal Signals
   int n = FractalPeriod;
   double padding = 15 * Point;

   for(int i = limit; i >= n; i--)
   {
      int pivotBar = i; // Bar being checked as fractal center

      // Check Down Fractal (Red Fractal / Low pivot)
      bool isDownFractal = true;
      for(int k = 1; k <= n; k++)
      {
         if(low[pivotBar - k] <= low[pivotBar] || low[pivotBar + k] < low[pivotBar])
         {
            isDownFractal = false;
            break;
         }
      }

      // Check Up Fractal (Green Fractal / High pivot)
      bool isUpFractal = true;
      for(int k = 1; k <= n; k++)
      {
         if(high[pivotBar - k] >= high[pivotBar] || high[pivotBar + k] > high[pivotBar])
         {
            isUpFractal = false;
            break;
         }
      }

      bool trendBullishAtPivot = (HmaRaw[pivotBar] > HmaRaw[pivotBar + 1]);
      bool trendBearishAtPivot = (HmaRaw[pivotBar] < HmaRaw[pivotBar + 1]);

      // BUY SIGNAL: Red Fractal formed ABOVE Bullish Trend
      if(isDownFractal && (low[pivotBar] > HmaRaw[pivotBar]) && trendBullishAtPivot)
      {
         BufferBuy[pivotBar] = low[pivotBar] - padding;

         if(pivotBar == n && EnableAlerts && Time[0] != lastAlertTime)
         {
            lastAlertTime = Time[0];
            string msg = "Market Waves BUY Signal on " + Symbol() + " (" + IntegerToString(Period()) + "M)";
            Alert(msg);
            if(SendPushAlerts) SendNotification(msg);
         }
      }

      // SELL SIGNAL: Green Fractal formed BELOW Bearish Trend
      if(isUpFractal && (high[pivotBar] < HmaRaw[pivotBar]) && trendBearishAtPivot)
      {
         BufferSell[pivotBar] = high[pivotBar] + padding;

         if(pivotBar == n && EnableAlerts && Time[0] != lastAlertTime)
         {
            lastAlertTime = Time[0];
            string msg = "Market Waves SELL Signal on " + Symbol() + " (" + IntegerToString(Period()) + "M)";
            Alert(msg);
            if(SendPushAlerts) SendNotification(msg);
         }
      }
   }

   UpdateCountdown();
   return(rates_total);
}
//+------------------------------------------------------------------+
