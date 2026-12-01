// Currency utility functions - Full ISO 4217 Currency List

export interface CurrencyInfo {
    code: string;
    symbol: string;
    name: string;
}

const currencies: Record<string, CurrencyInfo> = {
    AED: { code: 'AED', symbol: 'د.إ', name: 'United Arab Emirates Dirham' },
    AFN: { code: 'AFN', symbol: '؋', name: 'Afghan Afghani' },
    ALL: { code: 'ALL', symbol: 'L', name: 'Albanian Lek' },
    AMD: { code: 'AMD', symbol: '֏', name: 'Armenian Dram' },
    ANG: { code: 'ANG', symbol: 'ƒ', name: 'Netherlands Antillean Guilder' },
    AOA: { code: 'AOA', symbol: 'Kz', name: 'Angolan Kwanza' },
    ARS: { code: 'ARS', symbol: '$', name: 'Argentine Peso' },
    AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
    AWG: { code: 'AWG', symbol: 'ƒ', name: 'Aruban Florin' },
    AZN: { code: 'AZN', symbol: '₼', name: 'Azerbaijani Manat' },
    BAM: { code: 'BAM', symbol: 'KM', name: 'Bosnia-Herzegovina Convertible Mark' },
    BBD: { code: 'BBD', symbol: 'Bds$', name: 'Barbadian Dollar' },
    BDT: { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka' },
    BGN: { code: 'BGN', symbol: 'лв', name: 'Bulgarian Lev' },
    BHD: { code: 'BHD', symbol: '.د.ب', name: 'Bahraini Dinar' },
    BIF: { code: 'BIF', symbol: 'FBu', name: 'Burundian Franc' },
    BMD: { code: 'BMD', symbol: '$', name: 'Bermudan Dollar' },
    BND: { code: 'BND', symbol: 'B$', name: 'Brunei Dollar' },
    BOB: { code: 'BOB', symbol: 'Bs.', name: 'Bolivian Boliviano' },
    BRL: { code: 'BRL', symbol: 'R$', name: 'Brazilian Real' },
    BSD: { code: 'BSD', symbol: '$', name: 'Bahamian Dollar' },
    BTN: { code: 'BTN', symbol: 'Nu.', name: 'Bhutanese Ngultrum' },
    BWP: { code: 'BWP', symbol: 'P', name: 'Botswanan Pula' },
    BYN: { code: 'BYN', symbol: 'Br', name: 'Belarusian Ruble' },
    BZD: { code: 'BZD', symbol: 'BZ$', name: 'Belize Dollar' },
    CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar' },
    CDF: { code: 'CDF', symbol: 'FC', name: 'Congolese Franc' },
    CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc' },
    CLP: { code: 'CLP', symbol: '$', name: 'Chilean Peso' },
    CNY: { code: 'CNY', symbol: '¥', name: 'Chinese Yuan' },
    COP: { code: 'COP', symbol: '$', name: 'Colombian Peso' },
    CRC: { code: 'CRC', symbol: '₡', name: 'Costa Rican Colón' },
    CUC: { code: 'CUC', symbol: '$', name: 'Cuban Convertible Peso' },
    CUP: { code: 'CUP', symbol: '$', name: 'Cuban Peso' },
    CVE: { code: 'CVE', symbol: 'Esc', name: 'Cape Verdean Escudo' },
    CZK: { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna' },
    DJF: { code: 'DJF', symbol: 'Fdj', name: 'Djiboutian Franc' },
    DKK: { code: 'DKK', symbol: 'kr', name: 'Danish Krone' },
    DOP: { code: 'DOP', symbol: 'RD$', name: 'Dominican Peso' },
    DZD: { code: 'DZD', symbol: 'د.ج', name: 'Algerian Dinar' },
    EGP: { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound' },
    ERN: { code: 'ERN', symbol: 'Nfk', name: 'Eritrean Nakfa' },
    ETB: { code: 'ETB', symbol: 'Br', name: 'Ethiopian Birr' },
    EUR: { code: 'EUR', symbol: '€', name: 'Euro' },
    FJD: { code: 'FJD', symbol: 'FJ$', name: 'Fijian Dollar' },
    FKP: { code: 'FKP', symbol: '£', name: 'Falkland Islands Pound' },
    GBP: { code: 'GBP', symbol: '£', name: 'British Pound' },
    GEL: { code: 'GEL', symbol: '₾', name: 'Georgian Lari' },
    GHS: { code: 'GHS', symbol: 'GH₵', name: 'Ghanaian Cedi' },
    GIP: { code: 'GIP', symbol: '£', name: 'Gibraltar Pound' },
    GMD: { code: 'GMD', symbol: 'D', name: 'Gambian Dalasi' },
    GNF: { code: 'GNF', symbol: 'FG', name: 'Guinean Franc' },
    GTQ: { code: 'GTQ', symbol: 'Q', name: 'Guatemalan Quetzal' },
    GYD: { code: 'GYD', symbol: 'G$', name: 'Guyanaese Dollar' },
    HKD: { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar' },
    HNL: { code: 'HNL', symbol: 'L', name: 'Honduran Lempira' },
    HRK: { code: 'HRK', symbol: 'kn', name: 'Croatian Kuna' },
    HTG: { code: 'HTG', symbol: 'G', name: 'Haitian Gourde' },
    HUF: { code: 'HUF', symbol: 'Ft', name: 'Hungarian Forint' },
    IDR: { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah' },
    ILS: { code: 'ILS', symbol: '₪', name: 'Israeli New Shekel' },
    INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
    IQD: { code: 'IQD', symbol: 'ع.د', name: 'Iraqi Dinar' },
    IRR: { code: 'IRR', symbol: '﷼', name: 'Iranian Rial' },
    ISK: { code: 'ISK', symbol: 'kr', name: 'Icelandic Króna' },
    JMD: { code: 'JMD', symbol: 'J$', name: 'Jamaican Dollar' },
    JOD: { code: 'JOD', symbol: 'د.ا', name: 'Jordanian Dinar' },
    JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
    KES: { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling' },
    KGS: { code: 'KGS', symbol: 'сом', name: 'Kyrgyz Som' },
    KHR: { code: 'KHR', symbol: '៛', name: 'Cambodian Riel' },
    KMF: { code: 'KMF', symbol: 'CF', name: 'Comorian Franc' },
    KPW: { code: 'KPW', symbol: '₩', name: 'North Korean Won' },
    KRW: { code: 'KRW', symbol: '₩', name: 'South Korean Won' },
    KWD: { code: 'KWD', symbol: 'KD', name: 'Kuwaiti Dinar' },
    KYD: { code: 'KYD', symbol: '$', name: 'Cayman Islands Dollar' },
    KZT: { code: 'KZT', symbol: '₸', name: 'Kazakhstani Tenge' },
    LAK: { code: 'LAK', symbol: '₭', name: 'Laotian Kip' },
    LBP: { code: 'LBP', symbol: 'L£', name: 'Lebanese Pound' },
    LKR: { code: 'LKR', symbol: 'Rs', name: 'Sri Lankan Rupee' },
    LRD: { code: 'LRD', symbol: 'L$', name: 'Liberian Dollar' },
    LSL: { code: 'LSL', symbol: 'L', name: 'Lesotho Loti' },
    LYD: { code: 'LYD', symbol: 'LD', name: 'Libyan Dinar' },
    MAD: { code: 'MAD', symbol: 'MAD', name: 'Moroccan Dirham' },
    MDL: { code: 'MDL', symbol: 'L', name: 'Moldovan Leu' },
    MGA: { code: 'MGA', symbol: 'Ar', name: 'Malagasy Ariary' },
    MKD: { code: 'MKD', symbol: 'ден', name: 'Macedonian Denar' },
    MMK: { code: 'MMK', symbol: 'K', name: 'Myanmar Kyat' },
    MNT: { code: 'MNT', symbol: '₮', name: 'Mongolian Tugrik' },
    MOP: { code: 'MOP', symbol: 'MOP$', name: 'Macanese Pataca' },
    MRU: { code: 'MRU', symbol: 'UM', name: 'Mauritanian Ouguiya' },
    MUR: { code: 'MUR', symbol: '₨', name: 'Mauritian Rupee' },
    MVR: { code: 'MVR', symbol: 'Rf', name: 'Maldivian Rufiyaa' },
    MWK: { code: 'MWK', symbol: 'MK', name: 'Malawian Kwacha' },
    MXN: { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso' },
    MYR: { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit' },
    MZN: { code: 'MZN', symbol: 'MT', name: 'Mozambican Metical' },
    NAD: { code: 'NAD', symbol: 'N$', name: 'Namibian Dollar' },
    NGN: { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
    NIO: { code: 'NIO', symbol: 'C$', name: 'Nicaraguan Córdoba' },
    NOK: { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone' },
    NPR: { code: 'NPR', symbol: '₨', name: 'Nepalese Rupee' },
    NZD: { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar' },
    OMR: { code: 'OMR', symbol: 'ر.ع.', name: 'Omani Rial' },
    PAB: { code: 'PAB', symbol: 'B/.', name: 'Panamanian Balboa' },
    PEN: { code: 'PEN', symbol: 'S/.', name: 'Peruvian Sol' },
    PGK: { code: 'PGK', symbol: 'K', name: 'Papua New Guinean Kina' },
    PHP: { code: 'PHP', symbol: '₱', name: 'Philippine Peso' },
    PKR: { code: 'PKR', symbol: '₨', name: 'Pakistani Rupee' },
    PLN: { code: 'PLN', symbol: 'zł', name: 'Polish Zloty' },
    PYG: { code: 'PYG', symbol: '₲', name: 'Paraguayan Guarani' },
    QAR: { code: 'QAR', symbol: 'QR', name: 'Qatari Riyal' },
    RON: { code: 'RON', symbol: 'lei', name: 'Romanian Leu' },
    RSD: { code: 'RSD', symbol: 'дин.', name: 'Serbian Dinar' },
    RUB: { code: 'RUB', symbol: '₽', name: 'Russian Ruble' },
    RWF: { code: 'RWF', symbol: 'RWF', name: 'Rwandan Franc' },
    SAR: { code: 'SAR', symbol: 'SR', name: 'Saudi Riyal' },
    SBD: { code: 'SBD', symbol: 'SI$', name: 'Solomon Islands Dollar' },
    SCR: { code: 'SCR', symbol: 'SR', name: 'Seychellois Rupee' },
    SDG: { code: 'SDG', symbol: 'SD', name: 'Sudanese Pound' },
    SEK: { code: 'SEK', symbol: 'kr', name: 'Swedish Krona' },
    SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
    SHP: { code: 'SHP', symbol: '£', name: 'St. Helena Pound' },
    SLE: { code: 'SLE', symbol: 'Le', name: 'Sierra Leonean Leone' },
    SLL: { code: 'SLL', symbol: 'Le', name: 'Sierra Leonean Leone (1964—2022)' },
    SOS: { code: 'SOS', symbol: 'Sh', name: 'Somali Shilling' },
    SRD: { code: 'SRD', symbol: '$', name: 'Surinamese Dollar' },
    SSP: { code: 'SSP', symbol: '£', name: 'South Sudanese Pound' },
    STN: { code: 'STN', symbol: 'Db', name: 'São Tomé & Príncipe Dobra' },
    SVC: { code: 'SVC', symbol: '₡', name: 'Salvadoran Colón' },
    SYP: { code: 'SYP', symbol: 'LS', name: 'Syrian Pound' },
    SZL: { code: 'SZL', symbol: 'E', name: 'Swazi Lilangeni' },
    THB: { code: 'THB', symbol: '฿', name: 'Thai Baht' },
    TJS: { code: 'TJS', symbol: 'SM', name: 'Tajikistani Somoni' },
    TMT: { code: 'TMT', symbol: 'T', name: 'Turkmenistani Manat' },
    TND: { code: 'TND', symbol: 'DT', name: 'Tunisian Dinar' },
    TOP: { code: 'TOP', symbol: 'T$', name: 'Tongan Paʻanga' },
    TRY: { code: 'TRY', symbol: '₺', name: 'Turkish Lira' },
    TTD: { code: 'TTD', symbol: 'TT$', name: 'Trinidad & Tobago Dollar' },
    TWD: { code: 'TWD', symbol: 'NT$', name: 'New Taiwan Dollar' },
    TZS: { code: 'TZS', symbol: 'TSh', name: 'Tanzanian Shilling' },
    UAH: { code: 'UAH', symbol: '₴', name: 'Ukrainian Hryvnia' },
    UGX: { code: 'UGX', symbol: 'USh', name: 'Ugandan Shilling' },
    USD: { code: 'USD', symbol: '$', name: 'US Dollar' },
    UYU: { code: 'UYU', symbol: '$U', name: 'Uruguayan Peso' },
    UZS: { code: 'UZS', symbol: 'soʻm', name: 'Uzbekistani Som' },
    VES: { code: 'VES', symbol: 'Bs.', name: 'Venezuelan Bolívar' },
    VND: { code: 'VND', symbol: '₫', name: 'Vietnamese Dong' },
    VUV: { code: 'VUV', symbol: 'VT', name: 'Vanuatu Vatu' },
    WST: { code: 'WST', symbol: 'WS$', name: 'Samoan Tala' },
    XAF: { code: 'XAF', symbol: 'FCFA', name: 'Central African CFA Franc' },
    XCD: { code: 'XCD', symbol: 'EC$', name: 'East Caribbean Dollar' },
    XCG: { code: 'XCG', symbol: 'Cg.', name: 'Caribbean guilder' },
    XDR: { code: 'XDR', symbol: 'XDR', name: 'Special Drawing Rights' },
    XOF: { code: 'XOF', symbol: 'CFA', name: 'West African CFA Franc' },
    XPF: { code: 'XPF', symbol: '₣', name: 'CFP Franc' },
    XSU: { code: 'XSU', symbol: 'XSU', name: 'Sucre' },
    YER: { code: 'YER', symbol: '﷼', name: 'Yemeni Rial' },
    ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand' },
    ZMW: { code: 'ZMW', symbol: 'ZK', name: 'Zambian Kwacha' },
    ZWG: { code: 'ZWG', symbol: 'ZiG', name: 'Zimbabwean Gold' },
    ZWL: { code: 'ZWL', symbol: 'Z$', name: 'Zimbabwean Dollar (2009–2024)' },
};

export function getCurrencySymbol(code: string): string {
    if (!code) return '$';
    const upper = code.toUpperCase();
    if (currencies[upper]) {
        return currencies[upper].symbol;
    }
    try {
        const parts = new Intl.NumberFormat('en-US', { style: 'currency', currency: upper, currencyDisplay: 'narrowSymbol' }).formatToParts(0);
        const s = parts.find(p => p.type === 'currency')?.value;
        if (s) return s;
    } catch {
        // fallback
    }
    return code;
}

export function formatCurrency(amount: number, currencyCode: string = 'USD'): string {
    const symbol = getCurrencySymbol(currencyCode);
    return `${symbol}${amount.toFixed(2)}`;
}

export function getAllCurrencies(): CurrencyInfo[] {
    return Object.values(currencies).sort((a, b) => a.code.localeCompare(b.code));
}

export function getCurrencyInfo(code: string): CurrencyInfo {
    const upper = (code || 'USD').toUpperCase();
    return currencies[upper] || {
        code: upper,
        symbol: getCurrencySymbol(upper),
        name: upper
    };
}
