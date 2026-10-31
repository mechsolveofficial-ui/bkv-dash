#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Investment Dashboard Data Calculator
------------------------------------
محاسبه‌گر و استخراج‌کننده داده‌های بازار برای داشبورد سرمایه‌گذاری
خروجی: market_data.json
سازگار با GitHub Actions و اجرا در محیط سرور/لوکال
"""

import os
import sys
import json
import time
import re
from datetime import datetime, timezone
import requests
from bs4 import BeautifulSoup
import pandas as pd
import yfinance as yf

# Reconfigure stdout to UTF-8
if sys.stdout.encoding != 'utf-8':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

OUTPUT_FILE = "market_data.json"
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'fa,en-US;q=0.9,en;q=0.8',
}

failures = []

def to_int(raw):
    """تبدیل امن رشته قیمت (شامل ارقام فارسی، کاما و فاصله) به عدد صحیح."""
    if raw is None:
        return 0
    s = str(raw).translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹', '0123456789'))
    s = ''.join(ch for ch in s if ch.isdigit())
    return int(s) if s else 0

def to_float(raw):
    """تبدیل امن رشته به float."""
    if raw is None:
        return 0.0
    s = str(raw).translate(str.maketrans('۰۱۲۳۴۵۶۷۸۹', '0123456789'))
    s = ''.join(ch for ch in s if ch.isdigit() or ch in '.-')
    try:
        return float(s)
    except Exception:
        return 0.0

def fetch(url, tries=3, timeout=12):
    """دریافت محتوا با retry و تأخیر کوتاه."""
    for attempt in range(1, tries + 1):
        try:
            r = requests.get(url, headers=HEADERS, timeout=timeout)
            if r.status_code == 200:
                return r
            failures.append(f'{url} -> HTTP {r.status_code} (attempt {attempt})')
        except Exception as e:
            failures.append(f'{url} -> {type(e).__name__} (attempt {attempt})')
        time.sleep(1.0 * attempt)
    return None

def fetch_tgju(slug):
    """استخراج قیمت از صفحه پروفایل tgju در صورت در دسترس بودن."""
    r = fetch(f'https://www.tgju.org/profile/{slug}', tries=2, timeout=8)
    if not r:
        return None
    try:
        soup = BeautifulSoup(r.text, 'html.parser')
        span = soup.find('span', {'data-col': 'info.last_trade.PDrCotVal'})
        if span:
            return span.text.strip()
    except Exception as e:
        failures.append(f'tgju/{slug} parse error -> {e}')
    return None

def load_previous_data(file_path=OUTPUT_FILE):
    """لود کردن داده‌های قبلی برای استفاده به عنوان fallback در صورت قطعی اینترنت منبع."""
    if os.path.exists(file_path):
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                print(f"ℹ️ فایل قبلی '{file_path}' لود شد تا در صورت قطعی هر منبع استفاده شود.")
                return data
        except Exception as e:
            print(f"⚠️ خطا در خواندن دیتای قبلی: {e}")
    return None

def scrape_market_data(prev_data=None):
    """جمع‌آوری داده‌های لحظه‌ای ارز، طلا، سکه و فلزات."""
    p_curr = (prev_data or {}).get('currencies', {})
    p_gold = (prev_data or {}).get('gold', {})
    p_coins = (prev_data or {}).get('coins', {})
    p_metals = (prev_data or {}).get('metals', {})

    derham = 0
    dinar = 0
    usd_now = 0
    ounce_tala = 0.0
    gram18 = 0
    mazaneh = 0
    emami = 0
    rob = 0
    emami_bubble = 0.0
    rob_bubble = 0.0

    print("⏳ در حال استخراج نرخ‌های ارز و طلا...")

    # منبع اول: AlanChand (بسیار سریع و پایدار)
    try:
        r_curr = fetch('https://alanchand.com/', tries=3, timeout=10)
        if r_curr and r_curr.status_code == 200:
            soup = BeautifulSoup(r_curr.text, 'html.parser')
            for row in soup.find_all('tr'):
                cols = [td.get_text(strip=True) for td in row.find_all(['td', 'th'])]
                if not cols:
                    continue
                name = cols[0]
                if 'دلار آمریکا' in name and len(cols) >= 3:
                    usd_now = to_int(cols[1])
                elif 'درهم' in name and len(cols) >= 3:
                    derham = to_int(cols[1])
                elif 'دینار' in name and len(cols) >= 3:
                    # ۱۰۰ دینار عراق در الان‌چند -> ضرب در ۱۰ برای ۱۰۰۰ دینار
                    dinar = to_int(cols[1]) * 10
            print(f"   ✓ الان‌چند (ارز): دلار={usd_now:,} | درهم={derham:,} | دینار={dinar:,}")
    except Exception as e:
        failures.append(f'alanchand currencies -> {e}')

    try:
        r_gold = fetch('https://alanchand.com/gold-price', tries=3, timeout=10)
        if r_gold and r_gold.status_code == 200:
            soup = BeautifulSoup(r_gold.text, 'html.parser')
            for row in soup.find_all('tr'):
                cols = [td.get_text(strip=True) for td in row.find_all(['td', 'th'])]
                if not cols:
                    continue
                name = cols[0]
                if 'آبشده' in name and len(cols) >= 4:
                    mazaneh = to_int(cols[1].split('تومان')[0])
                elif 'طلای 18' in name and len(cols) >= 4:
                    gram18 = to_int(cols[1].split('تومان')[0])
                elif 'سکه امامی' in name and len(cols) >= 4:
                    emami = to_int(cols[1].split('تومان')[0])
                    if '(' in cols[3] and '%' in cols[3]:
                        emami_bubble = to_float(cols[3].split('(')[1].split('%')[0])
                elif 'ربع سکه' in name and len(cols) >= 4:
                    rob = to_int(cols[1].split('تومان')[0])
                    if '(' in cols[3] and '%' in cols[3]:
                        rob_bubble = to_float(cols[3].split('(')[1].split('%')[0])
                elif 'انس طلا' in name and len(cols) >= 2:
                    ounce_tala = to_float(cols[1].split('$')[0])
            print(f"   ✓ الان‌چند (طلا): انس={ounce_tala} | گرم ۱۸={gram18:,} | مظنه={mazaneh:,}")
            print(f"   ✓ الان‌چند (سکه): امامی={emami:,} (حباب: {emami_bubble}%) | ربع={rob:,} (حباب: {rob_bubble}%)")
    except Exception as e:
        failures.append(f'alanchand gold -> {e}')

    # اگر فیلدی در الان‌چند نبود، تلاش با TGJU به عنوان منبع مکمل
    if not derham:
        d_raw = fetch_tgju('price_aed')
        if d_raw: derham = to_int(d_raw) // 10
    if not dinar:
        iqd_raw = fetch_tgju('price_iqd')
        if iqd_raw: dinar = (to_int(iqd_raw) // 10) * 1000
    if not gram18:
        g_raw = fetch_tgju('geram18')
        if g_raw: gram18 = to_int(g_raw) // 10
    if not mazaneh:
        m_raw = fetch_tgju('mesghal')
        if m_raw: mazaneh = to_int(m_raw) // 10
    if not rob:
        r_raw = fetch_tgju('rob')
        if r_raw: rob = to_int(r_raw) // 10
    if not emami:
        e_raw = fetch_tgju('sekee')
        if e_raw: emami = to_int(e_raw) // 10
    if not rob_bubble:
        rb_raw = fetch_tgju('rob_blubber')
        if rb_raw and rob:
            rob_bubble = round((to_int(rb_raw) // 10) / rob * 100, 2)
    if not emami_bubble:
        eb_raw = fetch_tgju('coin_blubber')
        if eb_raw and emami:
            emami_bubble = round((to_int(eb_raw) // 10) / emami * 100, 2)

    # منبع مکمل برای انس جهانی طلا
    if not ounce_tala:
        try:
            r_live = fetch('https://www.livepriceofgold.com/', tries=2, timeout=8)
            if r_live:
                sp = BeautifulSoup(r_live.text, 'html.parser').find('span', {'data-price': 'XAUUSD'})
                if sp:
                    ounce_tala = to_float(sp.text)
        except Exception as e:
            failures.append(f'livepriceofgold -> {e}')

    if not ounce_tala:
        try:
            gold_ticker = yf.Ticker('GC=F').fast_info.get('last_price')
            if gold_ticker:
                ounce_tala = float(gold_ticker)
        except Exception as e:
            failures.append(f'yfinance GC=F last_price -> {e}')

    # فال‌بک به مقادیر قبلی در صورت خالی بودن
    if not derham and p_curr.get('derham'): derham = p_curr['derham']
    if not dinar and p_curr.get('dinar'): dinar = p_curr['dinar']
    if not usd_now and p_curr.get('tether'): usd_now = p_curr['tether']
    if not ounce_tala and p_gold.get('ounce'): ounce_tala = p_gold['ounce']
    if not gram18 and p_gold.get('gram18'): gram18 = p_gold['gram18']
    if not mazaneh and p_gold.get('mazaneh'): mazaneh = p_gold['mazaneh']
    if not emami and p_coins.get('emami'): emami = p_coins['emami']
    if not rob and p_coins.get('rob'): rob = p_coins['rob']
    if not emami_bubble and p_coins.get('emamiBubble'): emami_bubble = p_coins['emamiBubble']
    if not rob_bubble and p_coins.get('robBubble'): rob_bubble = p_coins['robBubble']

    # محاسبات استاندارد و حباب‌ها
    dollar_std = derham * 3.67
    usdt_now = usd_now
    tether_bubble = ((usdt_now - dollar_std) / dollar_std * 100) if dollar_std else 0.0

    mazaneh_std = (ounce_tala * usd_now) / 9.5742 if (ounce_tala and usd_now) else 0.0
    mazaneh_bubble_pct = ((mazaneh - mazaneh_std) / mazaneh_std * 100) if mazaneh_std else 0.0

    # فلزات
    gold24_std = gram18 * 995 / 750

    silver_gr_toman = 0.0
    copper_kg_toman = 0.0
    try:
        si_price = None
        try:
            si_price = yf.Ticker('SI=F').fast_info['last_price']
        except Exception:
            pass
        if not si_price:
            h = yf.Ticker('SI=F').history(period='2d')['Close']
            if not h.empty: si_price = float(h.iloc[-1])
        if si_price and usd_now:
            silver_gr_toman = (float(si_price) / 31.1035) * usd_now
    except Exception as e:
        failures.append(f'yfinance SI=F -> {e}')
        if p_metals.get('silverGram'): silver_gr_toman = p_metals['silverGram']

    try:
        hg_price = None
        try:
            hg_price = yf.Ticker('HG=F').fast_info['last_price']
        except Exception:
            pass
        if not hg_price:
            h = yf.Ticker('HG=F').history(period='2d')['Close']
            if not h.empty: hg_price = float(h.iloc[-1])
        if hg_price and usd_now:
            copper_kg_toman = (float(hg_price) / 0.4536) * usd_now
    except Exception as e:
        failures.append(f'yfinance HG=F -> {e}')
        if p_metals.get('copperKg'): copper_kg_toman = p_metals['copperKg']

    return {
        'currencies': {
            'derham': int(derham),
            'dinar': int(dinar),
            'dollarStd': round(float(dollar_std), 2),
            'tether': int(usdt_now),
            'tetherBubble': round(float(tether_bubble), 2),
        },
        'gold': {
            'ounce': round(float(ounce_tala), 2),
            'gram18': int(gram18),
            'mazaneh': int(mazaneh),
            'mazanehBubble': round(float(mazaneh_bubble_pct), 2),
        },
        'coins': {
            'rob': int(rob),
            'emami': int(emami),
            'robBubble': round(float(rob_bubble), 2),
            'emamiBubble': round(float(emami_bubble), 2),
        },
        'metals': {
            'gold24Std': round(float(gold24_std), 2),
            'silverGram': round(float(silver_gr_toman), 2),
            'copperKg': round(float(copper_kg_toman), 2),
        }
    }

def fetch_chart_data(prev_chart_data=None):
    """دریافت داده‌های تاریخی ۱۰ ساله طلا، نقره و مس از yfinance و محاسبه نسبت‌ها."""
    print("⏳ در حال استخراج دیتای تاریخی ۱۰ ساله (طلا، نقره، مس)...")
    try:
        gold = yf.Ticker('GC=F').history(period='10y')['Close']
        silver = yf.Ticker('SI=F').history(period='10y')['Close']
        copper = yf.Ticker('HG=F').history(period='10y')['Close']

        df = pd.concat([gold, silver, copper], axis=1).dropna()
        df.columns = ['Gold', 'Silver', 'Copper']

        chart_data_list = []
        for date, row in df.iterrows():
            g = float(row['Gold'])
            s = float(row['Silver'])
            c = float(row['Copper'])
            if g > 0 and c > 0:
                chart_data_list.append({
                    'date': date.strftime('%Y-%m-%d'),
                    'silverRatio': round(s / g, 6),
                    'copperRatio': round(c / g, 6),
                    'silverCopperRatio': round(s / c, 4),
                })
        print(f"   ✓ تعداد {len(chart_data_list)} نقطه تاریخی با موفقیت پردازش شد.")
        return chart_data_list
    except Exception as e:
        failures.append(f'chart data history -> {e}')
        print(f"⚠️ خطا در دریافت دیتای نمودار: {e}")
        if prev_chart_data:
            print("ℹ️ استفاده از دیتای نمودار قبلی...")
            return prev_chart_data
        return []

def main():
    print("=" * 60)
    print("🚀 اجرای پایپ‌لاین محاسبه دیتای داشبورد سرمایه‌گذاری")
    print("=" * 60)

    prev_data = load_previous_data()
    prev_chart = prev_data.get('chartData') if prev_data else None

    market = scrape_market_data(prev_data)
    chart_data = fetch_chart_data(prev_chart)

    now_utc = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    final_output = {
        'currencies': market['currencies'],
        'gold': market['gold'],
        'coins': market['coins'],
        'metals': market['metals'],
        'chartData': chart_data,
        'meta': {
            'generated_at_utc': now_utc,
            'source': 'investment_calc.py',
            'status': 'ok' if not failures else 'partial',
        }
    }

    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(final_output, f, ensure_ascii=False, indent=2)

    print(f"\n✅ فایل '{OUTPUT_FILE}' با موفقیت تولید شد.")
    print("════════════════ خلاصه داده‌ها ════════════════")
    for k in ('currencies', 'gold', 'coins', 'metals'):
        print(f"{k:12s}:", json.dumps(final_output[k], ensure_ascii=False))
    print(f"{'chartData':12s}: {len(chart_data)} رکورد تاریخی")
    print("════════════════════════════════════════════════")

    if failures:
        print(f"⚠️ تعداد {len(failures)} هشدار/خطا در زمان اجرا ثبت شد:")
        for fail in failures:
            print("  •", fail)

if __name__ == '__main__':
    main()
