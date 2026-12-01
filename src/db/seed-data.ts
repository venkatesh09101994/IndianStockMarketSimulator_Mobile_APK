/**
 * AUTO-GENERATED FILE - do not edit by hand.
 *
 * Source: src/assets/data/nifty50.csv + src/assets/data/default-prices.json
 * Regenerate with: npm run seed:gen
 */

/** Money is stored in paise (integer) everywhere to avoid float drift. */
export interface SeedStock {
  symbol: string;
  yfSymbol: string;
  exchange: string;
  companyName: string;
  sector: string | null;
  industry: string | null;
  description: string | null;
  /** Offline base price in paise, used until a live/replay quote replaces it. */
  basePricePaise: number;
}

export const SEED_STOCKS: readonly SeedStock[] = [
  {
    "symbol": "ADANIENT",
    "yfSymbol": "ADANIENT.NS",
    "exchange": "NSE",
    "companyName": "Adani Enterprises Ltd",
    "sector": "Metals & Mining",
    "industry": "Trading & Infrastructure",
    "description": "Adani Enterprises is the flagship company of Adani Group focusing on incubation of new infrastructure businesses.",
    "basePricePaise": 258475
  },
  {
    "symbol": "ADANIGREEN",
    "yfSymbol": "ADANIGREEN.NS",
    "exchange": "NSE",
    "companyName": "Adani Green Energy Ltd",
    "sector": "Utilities",
    "industry": "Renewable Power Generation",
    "description": "Adani Green Energy is one of India largest renewable power generation companies.",
    "basePricePaise": 130058
  },
  {
    "symbol": "ADANIPORTS",
    "yfSymbol": "ADANIPORTS.NS",
    "exchange": "NSE",
    "companyName": "Adani Ports and Special Economic Zone Ltd",
    "sector": "Infrastructure",
    "industry": "Port Infrastructure & Logistics",
    "description": "Adani Ports is India largest private commercial port operator and logistics player.",
    "basePricePaise": 185290
  },
  {
    "symbol": "ADANIPOWER",
    "yfSymbol": "ADANIPOWER.NS",
    "exchange": "NSE",
    "companyName": "Adani Power Ltd",
    "sector": "Utilities",
    "industry": "Electric Power Generation",
    "description": "Adani Power is a leading thermal and solar power generation company in India.",
    "basePricePaise": 18944
  },
  {
    "symbol": "AMBUJACEM",
    "yfSymbol": "AMBUJACEM.NS",
    "exchange": "NSE",
    "companyName": "Ambuja Cements Ltd",
    "sector": "Construction Materials",
    "industry": "Cement & Building Materials",
    "description": "Ambuja Cements is one of the premier cement manufacturers in India.",
    "basePricePaise": 58000
  },
  {
    "symbol": "APOLLOHOSP",
    "yfSymbol": "APOLLOHOSP.NS",
    "exchange": "NSE",
    "companyName": "Apollo Hospitals Enterprise Ltd",
    "sector": "Healthcare",
    "industry": "Hospitals",
    "description": "Apollo Hospitals is India's largest healthcare provider network of multi-speciality hospitals and pharmacies.",
    "basePricePaise": 685000
  },
  {
    "symbol": "ASIANPAINT",
    "yfSymbol": "ASIANPAINT.NS",
    "exchange": "NSE",
    "companyName": "Asian Paints Ltd",
    "sector": "Consumer Goods",
    "industry": "Paints & Home Decor",
    "description": "Asian Paints is India's leading and Asia's third largest paint company, operating across 15 countries with 27 paint manufacturing facilities.",
    "basePricePaise": 230084
  },
  {
    "symbol": "AXISBANK",
    "yfSymbol": "AXISBANK.NS",
    "exchange": "NSE",
    "companyName": "Axis Bank Ltd",
    "sector": "Financial Services",
    "industry": "Private Banking",
    "description": "Axis Bank is the third largest private bank in India offering full financial suites to retail, corporate, and small business banking clients.",
    "basePricePaise": 121607
  },
  {
    "symbol": "BAJAJ-AUTO",
    "yfSymbol": "BAJAJ-AUTO.NS",
    "exchange": "NSE",
    "companyName": "Bajaj Auto Ltd",
    "sector": "Automobile",
    "industry": "Two & Three Wheelers",
    "description": "Bajaj Auto is the world's third largest manufacturer of motorcycles and the largest manufacturer of three-wheelers.",
    "basePricePaise": 995000
  },
  {
    "symbol": "BAJAJFINSV",
    "yfSymbol": "BAJAJFINSV.NS",
    "exchange": "NSE",
    "companyName": "Bajaj Finserv Ltd",
    "sector": "Financial Services",
    "industry": "Financial Services Holding",
    "description": "Bajaj Finserv is the financial arm of the Bajaj Group, operating in consumer lending, asset management, general insurance, and health.",
    "basePricePaise": 166293
  },
  {
    "symbol": "BAJFINANCE",
    "yfSymbol": "BAJFINANCE.NS",
    "exchange": "NSE",
    "companyName": "Bajaj Finance Ltd",
    "sector": "Financial Services",
    "industry": "NBFC Lending",
    "description": "Bajaj Finance is one of the most diversified non-banking financial companies in the Indian market, serving retail, SME and commercial clients.",
    "basePricePaise": 93408
  },
  {
    "symbol": "BANKBARODA",
    "yfSymbol": "BANKBARODA.NS",
    "exchange": "NSE",
    "companyName": "Bank of Baroda",
    "sector": "Financial Services",
    "industry": "Public Sector Bank",
    "description": "Bank of Baroda is one of the largest public sector banks in India.",
    "basePricePaise": 23930
  },
  {
    "symbol": "BEL",
    "yfSymbol": "BEL.NS",
    "exchange": "NSE",
    "companyName": "Bharat Electronics Ltd",
    "sector": "Capital Goods",
    "industry": "Defense & Aerospace Electronics",
    "description": "Bharat Electronics Ltd is a state-owned aerospace and defense company.",
    "basePricePaise": 36940
  },
  {
    "symbol": "BERGEPAINT",
    "yfSymbol": "BERGEPAINT.NS",
    "exchange": "NSE",
    "companyName": "Berger Paints India Ltd",
    "sector": "Consumer Goods",
    "industry": "Decorative & Industrial Paints",
    "description": "Berger Paints India is the second-largest paint company in India.",
    "basePricePaise": 48000
  },
  {
    "symbol": "BHARTIARTL",
    "yfSymbol": "BHARTIARTL.NS",
    "exchange": "NSE",
    "companyName": "Bharti Airtel Ltd",
    "sector": "Telecommunication",
    "industry": "Telecom Services",
    "description": "Bharti Airtel is a leading global telecommunications company with operations in 18 countries across South Asia and Africa, providing 4G, 5G, and enterprise connectivity.",
    "basePricePaise": 197281
  },
  {
    "symbol": "BHEL",
    "yfSymbol": "BHEL.NS",
    "exchange": "NSE",
    "companyName": "Bharat Heavy Electricals Ltd",
    "sector": "Capital Goods",
    "industry": "Heavy Electrical Equipment",
    "description": "BHEL is India premier engineering and manufacturing enterprise for power equipment.",
    "basePricePaise": 39038
  },
  {
    "symbol": "BOSCHLTD",
    "yfSymbol": "BOSCHLTD.NS",
    "exchange": "NSE",
    "companyName": "Bosch Ltd",
    "sector": "Automobile",
    "industry": "Auto Parts & Systems",
    "description": "Bosch Ltd is a leading supplier of mobility solutions and automotive systems.",
    "basePricePaise": 3320000
  },
  {
    "symbol": "BPCL",
    "yfSymbol": "BPCL.NS",
    "exchange": "NSE",
    "companyName": "Bharat Petroleum Corporation Ltd",
    "sector": "Energy",
    "industry": "Refining & Marketing",
    "description": "BPCL is an Indian public sector undertaking under the ownership of Ministry of Petroleum and Natural Gas.",
    "basePricePaise": 28531
  },
  {
    "symbol": "BRITANNIA",
    "yfSymbol": "BRITANNIA.NS",
    "exchange": "NSE",
    "companyName": "Britannia Industries Ltd",
    "sector": "Consumer Goods",
    "industry": "Bakery & Dairy",
    "description": "Britannia Industries is one of India's most trusted food brands producing bakery and dairy products.",
    "basePricePaise": 463376
  },
  {
    "symbol": "CANBK",
    "yfSymbol": "CANBK.NS",
    "exchange": "NSE",
    "companyName": "Canara Bank",
    "sector": "Financial Services",
    "industry": "Public Sector Bank",
    "description": "Canara Bank is a major Indian public sector bank operating globally.",
    "basePricePaise": 11824
  },
  {
    "symbol": "CGPOWER",
    "yfSymbol": "CGPOWER.NS",
    "exchange": "NSE",
    "companyName": "CG Power and Industrial Solutions Ltd",
    "sector": "Capital Goods",
    "industry": "Power Systems & Industrial Equipment",
    "description": "CG Power delivers transformers, switchgears, and industrial motors.",
    "basePricePaise": 80700
  },
  {
    "symbol": "CHOLAFIN",
    "yfSymbol": "CHOLAFIN.NS",
    "exchange": "NSE",
    "companyName": "Cholamandalam Investment and Finance Co Ltd",
    "sector": "Financial Services",
    "industry": "NBFC & Vehicle Finance",
    "description": "Cholamandalam is a leading NBFC offering vehicle and SME financing.",
    "basePricePaise": 158963
  },
  {
    "symbol": "CIPLA",
    "yfSymbol": "CIPLA.NS",
    "exchange": "NSE",
    "companyName": "Cipla Ltd",
    "sector": "Healthcare",
    "industry": "Pharmaceuticals",
    "description": "Cipla is a global pharmaceutical company focused on agile and sustainable growth",
    "basePricePaise": 136779
  },
  {
    "symbol": "COALINDIA",
    "yfSymbol": "COALINDIA.NS",
    "exchange": "NSE",
    "companyName": "Coal India Ltd",
    "sector": "Energy",
    "industry": "Coal Mining",
    "description": "Coal India is an Indian central public sector undertaking under the ownership of Ministry of Coal, and the largest coal producer in the world.",
    "basePricePaise": 39124
  },
  {
    "symbol": "COLPAL",
    "yfSymbol": "COLPAL.NS",
    "exchange": "NSE",
    "companyName": "Colgate-Palmolive (India) Ltd",
    "sector": "Consumer Goods",
    "industry": "Oral Care & FMCG",
    "description": "Colgate-Palmolive India is the market leader in oral care products.",
    "basePricePaise": 160534
  },
  {
    "symbol": "DABUR",
    "yfSymbol": "DABUR.NS",
    "exchange": "NSE",
    "companyName": "Dabur India Ltd",
    "sector": "Consumer Goods",
    "industry": "Ayurvedic & Natural Health Care",
    "description": "Dabur India is one of India largest FMCG companies specializing in Ayurvedic health.",
    "basePricePaise": 36673
  },
  {
    "symbol": "DIVISLAB",
    "yfSymbol": "DIVISLAB.NS",
    "exchange": "NSE",
    "companyName": "Divi's Laboratories Ltd",
    "sector": "Healthcare",
    "industry": "Active Pharma Ingredients",
    "description": "Divi's is among the leading pharmaceutical companies in the world manufacturing Active Pharmaceutical Ingredients (APIs).",
    "basePricePaise": 970452
  },
  {
    "symbol": "DLF",
    "yfSymbol": "DLF.NS",
    "exchange": "NSE",
    "companyName": "DLF Ltd",
    "sector": "Real Estate",
    "industry": "Real Estate Development",
    "description": "DLF is India largest publicly listed real estate company.",
    "basePricePaise": 69180
  },
  {
    "symbol": "DRREDDY",
    "yfSymbol": "DRREDDY.NS",
    "exchange": "NSE",
    "companyName": "Dr Reddy's Laboratories Ltd",
    "sector": "Healthcare",
    "industry": "Pharmaceuticals",
    "description": "Dr. Reddy's is an integrated global pharmaceutical company committed to providing affordable and innovative medicines.",
    "basePricePaise": 134592
  },
  {
    "symbol": "EICHERMOT",
    "yfSymbol": "EICHERMOT.NS",
    "exchange": "NSE",
    "companyName": "Eicher Motors Ltd",
    "sector": "Automobile",
    "industry": "Two Wheelers & Commercial",
    "description": "Eicher Motors is the parent company of Royal Enfield",
    "basePricePaise": 720941
  },
  {
    "symbol": "GAIL",
    "yfSymbol": "GAIL.NS",
    "exchange": "NSE",
    "companyName": "GAIL (India) Ltd",
    "sector": "Energy",
    "industry": "Natural Gas Processing & Transmission",
    "description": "GAIL is the leader in natural gas transmission and city gas distribution.",
    "basePricePaise": 16644
  },
  {
    "symbol": "GODREJCP",
    "yfSymbol": "GODREJCP.NS",
    "exchange": "NSE",
    "companyName": "Godrej Consumer Products Ltd",
    "sector": "Consumer Goods",
    "industry": "Personal & Home Care FMCG",
    "description": "Godrej Consumer Products is a leading FMCG company in hair care and personal wash.",
    "basePricePaise": 81243
  },
  {
    "symbol": "GODREJPROP",
    "yfSymbol": "GODREJPROP.NS",
    "exchange": "NSE",
    "companyName": "Godrej Properties Ltd",
    "sector": "Real Estate",
    "industry": "Residential & Commercial Realty",
    "description": "Godrej Properties combines brand excellence with sustainable real estate design.",
    "basePricePaise": 285000
  },
  {
    "symbol": "GRASIM",
    "yfSymbol": "GRASIM.NS",
    "exchange": "NSE",
    "companyName": "Grasim Industries Ltd",
    "sector": "Construction Materials",
    "industry": "Diversified",
    "description": "Grasim Industries is a flagship company of the Aditya Birla Group",
    "basePricePaise": 294601
  },
  {
    "symbol": "HAL",
    "yfSymbol": "HAL.NS",
    "exchange": "NSE",
    "companyName": "Hindustan Aeronautics Ltd",
    "sector": "Capital Goods",
    "industry": "Aerospace & Defense",
    "description": "Hindustan Aeronautics Limited is a premier aerospace and defense manufacturer.",
    "basePricePaise": 484961
  },
  {
    "symbol": "HAVELLS",
    "yfSymbol": "HAVELLS.NS",
    "exchange": "NSE",
    "companyName": "Havells India Ltd",
    "sector": "Consumer Goods",
    "industry": "Fast Moving Electrical Goods",
    "description": "Havells India is a leading Fast Moving Electrical Goods (FMEG) company.",
    "basePricePaise": 101420
  },
  {
    "symbol": "HCLTECH",
    "yfSymbol": "HCLTECH.NS",
    "exchange": "NSE",
    "companyName": "HCL Technologies Ltd",
    "sector": "Information Technology",
    "industry": "IT Services",
    "description": "HCLTech is a global technology company home to more than 227",
    "basePricePaise": 141495
  },
  {
    "symbol": "HDFCBANK",
    "yfSymbol": "HDFCBANK.NS",
    "exchange": "NSE",
    "companyName": "HDFC Bank Ltd",
    "sector": "Financial Services",
    "industry": "Private Banking",
    "description": "HDFC Bank is India's largest private sector bank by assets and market capitalization, offering retail and corporate banking services across the country.",
    "basePricePaise": 68657
  },
  {
    "symbol": "HDFCLIFE",
    "yfSymbol": "HDFCLIFE.NS",
    "exchange": "NSE",
    "companyName": "HDFC Life Insurance Co Ltd",
    "sector": "Financial Services",
    "industry": "Life Insurance",
    "description": "HDFC Life offers a range of individual and group insurance solutions across life",
    "basePricePaise": 52013
  },
  {
    "symbol": "HEROMOTOCO",
    "yfSymbol": "HEROMOTOCO.NS",
    "exchange": "NSE",
    "companyName": "Hero MotoCorp Ltd",
    "sector": "Automobile",
    "industry": "Two Wheelers",
    "description": "Hero MotoCorp is the world's largest manufacturer of two-wheelers in terms of unit volume sales in a calendar year.",
    "basePricePaise": 511481
  },
  {
    "symbol": "HINDALCO",
    "yfSymbol": "HINDALCO.NS",
    "exchange": "NSE",
    "companyName": "Hindalco Industries Ltd",
    "sector": "Metals & Mining",
    "industry": "Aluminium & Copper",
    "description": "Hindalco is an industry-leading metals company producing aluminium and copper.",
    "basePricePaise": 88136
  },
  {
    "symbol": "HINDUNILVR",
    "yfSymbol": "HINDUNILVR.NS",
    "exchange": "NSE",
    "companyName": "Hindustan Unilever Ltd",
    "sector": "Consumer Goods",
    "industry": "FMCG",
    "description": "Hindustan Unilever is India's largest consumer goods company, with daily household brands spanning home care, personal care, and foods.",
    "basePricePaise": 185766
  },
  {
    "symbol": "ICICIBANK",
    "yfSymbol": "ICICIBANK.NS",
    "exchange": "NSE",
    "companyName": "ICICI Bank Ltd",
    "sector": "Financial Services",
    "industry": "Private Banking",
    "description": "ICICI Bank offers a wide range of banking products and financial services for corporate and retail customers through a variety of delivery channels.",
    "basePricePaise": 139117
  },
  {
    "symbol": "ICICIGI",
    "yfSymbol": "ICICIGI.NS",
    "exchange": "NSE",
    "companyName": "ICICI Lombard General Insurance Co Ltd",
    "sector": "Financial Services",
    "industry": "General Insurance",
    "description": "ICICI Lombard is one of the largest private sector non-life insurers in India.",
    "basePricePaise": 157294
  },
  {
    "symbol": "ICICIPRULI",
    "yfSymbol": "ICICIPRULI.NS",
    "exchange": "NSE",
    "companyName": "ICICI Prudential Life Insurance Co Ltd",
    "sector": "Financial Services",
    "industry": "Life Insurance",
    "description": "ICICI Prudential Life Insurance is a leading private life insurer in India.",
    "basePricePaise": 41184
  },
  {
    "symbol": "INDUSINDBK",
    "yfSymbol": "INDUSINDBK.NS",
    "exchange": "NSE",
    "companyName": "IndusInd Bank Ltd",
    "sector": "Financial Services",
    "industry": "Private Bank",
    "description": "IndusInd Bank is a universal bank catering to both consumer and corporate banking requirements.",
    "basePricePaise": 84907
  },
  {
    "symbol": "INFY",
    "yfSymbol": "INFY.NS",
    "exchange": "NSE",
    "companyName": "Infosys Ltd",
    "sector": "Information Technology",
    "industry": "IT Services",
    "description": "Infosys is a global leader in next-generation digital services and consulting, providing digital transformation architectures to clients in over 56 countries.",
    "basePricePaise": 116440
  },
  {
    "symbol": "IOC",
    "yfSymbol": "IOC.NS",
    "exchange": "NSE",
    "companyName": "Indian Oil Corporation Ltd",
    "sector": "Energy",
    "industry": "Petroleum Refining & Marketing",
    "description": "Indian Oil Corporation is India largest commercial enterprise and oil refiner.",
    "basePricePaise": 12978
  },
  {
    "symbol": "IRCTC",
    "yfSymbol": "IRCTC.NS",
    "exchange": "NSE",
    "companyName": "Indian Railway Catering and Tourism Corp Ltd",
    "sector": "Consumer Goods",
    "industry": "Railway Ticketing & Tourism",
    "description": "IRCTC handles ticketing, catering, and tourism services for Indian Railways.",
    "basePricePaise": 43887
  },
  {
    "symbol": "IRFC",
    "yfSymbol": "IRFC.NS",
    "exchange": "NSE",
    "companyName": "Indian Railway Finance Corporation Ltd",
    "sector": "Financial Services",
    "industry": "Railway Infrastructure Financing",
    "description": "IRFC is a dedicated financing arm of Indian Railways.",
    "basePricePaise": 7414
  },
  {
    "symbol": "ITC",
    "yfSymbol": "ITC.NS",
    "exchange": "NSE",
    "companyName": "ITC Ltd",
    "sector": "Consumer Goods",
    "industry": "FMCG & Hotels",
    "description": "ITC is one of India's foremost private sector companies with diversified presence in FMCG, Hotels, Paperboards & Packaging, and Agri Business.",
    "basePricePaise": 26463
  },
  {
    "symbol": "JINDALSTEL",
    "yfSymbol": "JINDALSTEL.NS",
    "exchange": "NSE",
    "companyName": "Jindal Steel & Power Ltd",
    "sector": "Metals & Mining",
    "industry": "Steel Manufacturing & Power",
    "description": "Jindal Steel & Power is a leading Indian industrial steel powerhouse.",
    "basePricePaise": 105994
  },
  {
    "symbol": "JIOFIN",
    "yfSymbol": "JIOFIN.NS",
    "exchange": "NSE",
    "companyName": "Jio Financial Services Ltd",
    "sector": "Financial Services",
    "industry": "Digital Financial Services",
    "description": "Jio Financial Services offers payments, lending, and asset management.",
    "basePricePaise": 20523
  },
  {
    "symbol": "JSWSTEEL",
    "yfSymbol": "JSWSTEEL.NS",
    "exchange": "NSE",
    "companyName": "JSW Steel Ltd",
    "sector": "Metals & Mining",
    "industry": "Steel",
    "description": "JSW Steel is the flagship business of the diversified USD 23 billion JSW Group.",
    "basePricePaise": 124549
  },
  {
    "symbol": "KOTAKBANK",
    "yfSymbol": "KOTAKBANK.NS",
    "exchange": "NSE",
    "companyName": "Kotak Mahindra Bank Ltd",
    "sector": "Financial Services",
    "industry": "Private Banking",
    "description": "Kotak Mahindra Bank is a premier financial institution in India providing wealth management, banking, insurance, and investment banking services.",
    "basePricePaise": 45956
  },
  {
    "symbol": "LT",
    "yfSymbol": "LT.NS",
    "exchange": "NSE",
    "companyName": "Larsen & Toubro Ltd",
    "sector": "Construction",
    "industry": "Engineering & Capital Goods",
    "description": "Larsen & Toubro is an Indian multinational engaged in EPC projects, hi-tech manufacturing and engineering services operating in over 50 countries worldwide.",
    "basePricePaise": 384658
  },
  {
    "symbol": "LTIM",
    "yfSymbol": "LTIM.NS",
    "exchange": "NSE",
    "companyName": "LTIMindtree Ltd",
    "sector": "Information Technology",
    "industry": "IT Services & Digital Consulting",
    "description": "LTIMindtree is a global technology consulting and digital solutions company.",
    "basePricePaise": 592000
  },
  {
    "symbol": "LUPIN",
    "yfSymbol": "LUPIN.NS",
    "exchange": "NSE",
    "companyName": "Lupin Ltd",
    "sector": "Healthcare",
    "industry": "Pharmaceuticals & Generics",
    "description": "Lupin is an innovation-led transnational pharmaceutical company.",
    "basePricePaise": 199806
  },
  {
    "symbol": "M&M",
    "yfSymbol": "M&M.NS",
    "exchange": "NSE",
    "companyName": "Mahindra & Mahindra Ltd",
    "sector": "Automobile",
    "industry": "Automotive & Farm Equipment",
    "description": "Mahindra & Mahindra is an Indian multinational automotive manufacturing corporation and the world's largest tractor manufacturer by volume.",
    "basePricePaise": 289000
  },
  {
    "symbol": "MARICO",
    "yfSymbol": "MARICO.NS",
    "exchange": "NSE",
    "companyName": "Marico Ltd",
    "sector": "Consumer Goods",
    "industry": "FMCG (Parachute, Saffola)",
    "description": "Marico is one of India leading consumer goods companies in beauty and wellness.",
    "basePricePaise": 62500
  },
  {
    "symbol": "MARUTI",
    "yfSymbol": "MARUTI.NS",
    "exchange": "NSE",
    "companyName": "Maruti Suzuki India Ltd",
    "sector": "Automobile",
    "industry": "Passenger Vehicles",
    "description": "Maruti Suzuki is the largest automobile manufacturer in India, pioneering personal mobility with an extensive sales and service network.",
    "basePricePaise": 1138979
  },
  {
    "symbol": "MAXHEALTH",
    "yfSymbol": "MAXHEALTH.NS",
    "exchange": "NSE",
    "companyName": "Max Healthcare Institute Ltd",
    "sector": "Healthcare",
    "industry": "Hospitals & Medical Centers",
    "description": "Max Healthcare is one of India largest hospital network providers.",
    "basePricePaise": 85226
  },
  {
    "symbol": "MOTHERSON",
    "yfSymbol": "MOTHERSON.NS",
    "exchange": "NSE",
    "companyName": "Samvardhana Motherson International Ltd",
    "sector": "Automobile",
    "industry": "Automotive Components & Wiring",
    "description": "Samvardhana Motherson is a premier automotive component manufacturer.",
    "basePricePaise": 15748
  },
  {
    "symbol": "MUTHOOTFIN",
    "yfSymbol": "MUTHOOTFIN.NS",
    "exchange": "NSE",
    "companyName": "Muthoot Finance Ltd",
    "sector": "Financial Services",
    "industry": "Gold Financing NBFC",
    "description": "Muthoot Finance is India largest gold loan NBFC.",
    "basePricePaise": 242927
  },
  {
    "symbol": "NAUKRI",
    "yfSymbol": "NAUKRI.NS",
    "exchange": "NSE",
    "companyName": "Info Edge (India) Ltd",
    "sector": "Information Technology",
    "industry": "Internet Classifieds & Tech Platforms",
    "description": "Info Edge operates Naukri.com, 99acres.com, and Jeevansathi.com.",
    "basePricePaise": 117643
  },
  {
    "symbol": "NESTLEIND",
    "yfSymbol": "NESTLEIND.NS",
    "exchange": "NSE",
    "companyName": "Nestle India Ltd",
    "sector": "Consumer Goods",
    "industry": "Packaged Food",
    "description": "Nestle India is a subsidiary of Nestle",
    "basePricePaise": 117055
  },
  {
    "symbol": "NHPC",
    "yfSymbol": "NHPC.NS",
    "exchange": "NSE",
    "companyName": "NHPC Ltd",
    "sector": "Utilities",
    "industry": "Hydroelectric Power Generation",
    "description": "NHPC is India largest hydropower utility enterprise.",
    "basePricePaise": 7723
  },
  {
    "symbol": "NTPC",
    "yfSymbol": "NTPC.NS",
    "exchange": "NSE",
    "companyName": "NTPC Ltd",
    "sector": "Power",
    "industry": "Power Generation",
    "description": "NTPC is India's largest energy conglomerate with roots planted way back in 1975 to accelerate power development in India.",
    "basePricePaise": 31250
  },
  {
    "symbol": "ONGC",
    "yfSymbol": "ONGC.NS",
    "exchange": "NSE",
    "companyName": "Oil & Natural Gas Corporation Ltd",
    "sector": "Energy",
    "industry": "Oil & Gas Exploration",
    "description": "ONGC is the largest crude oil and natural gas company in India, contributing around 71% to domestic Indian production.",
    "basePricePaise": 22540
  },
  {
    "symbol": "PERSISTENT",
    "yfSymbol": "PERSISTENT.NS",
    "exchange": "NSE",
    "companyName": "Persistent Systems Ltd",
    "sector": "Information Technology",
    "industry": "Digital Engineering & Cloud Services",
    "description": "Persistent Systems is a trusted digital engineering partner.",
    "basePricePaise": 595368
  },
  {
    "symbol": "PFC",
    "yfSymbol": "PFC.NS",
    "exchange": "NSE",
    "companyName": "Power Finance Corporation Ltd",
    "sector": "Financial Services",
    "industry": "Power Sector Infrastructure Lending",
    "description": "Power Finance Corporation funds power generation and transmission projects.",
    "basePricePaise": 31639
  },
  {
    "symbol": "PIDILITIND",
    "yfSymbol": "PIDILITIND.NS",
    "exchange": "NSE",
    "companyName": "Pidilite Industries Ltd",
    "sector": "Consumer Goods",
    "industry": "Adhesives & Consumer Chemicals",
    "description": "Pidilite is the maker of Fevicol, M-Seal, and Dr. Fixit adhesives.",
    "basePricePaise": 143661
  },
  {
    "symbol": "PNB",
    "yfSymbol": "PNB.NS",
    "exchange": "NSE",
    "companyName": "Punjab National Bank",
    "sector": "Financial Services",
    "industry": "Public Sector Bank",
    "description": "Punjab National Bank is the second-largest public sector bank in India.",
    "basePricePaise": 12299
  },
  {
    "symbol": "POLYCAB",
    "yfSymbol": "POLYCAB.NS",
    "exchange": "NSE",
    "companyName": "Polycab India Ltd",
    "sector": "Capital Goods",
    "industry": "Wires, Cables & Electrical Goods",
    "description": "Polycab India is the largest manufacturer of wires and cables in India.",
    "basePricePaise": 655000
  },
  {
    "symbol": "POWERGRID",
    "yfSymbol": "POWERGRID.NS",
    "exchange": "NSE",
    "companyName": "Power Grid Corporation of India Ltd",
    "sector": "Power",
    "industry": "Power Transmission",
    "description": "Power Grid transmits about 50% of the total power generated in India on its massive interstate power transmission network.",
    "basePricePaise": 26181
  },
  {
    "symbol": "RECLTD",
    "yfSymbol": "RECLTD.NS",
    "exchange": "NSE",
    "companyName": "REC Ltd",
    "sector": "Financial Services",
    "industry": "Rural Electrification Financing",
    "description": "REC Limited finances power projects across India.",
    "basePricePaise": 28811
  },
  {
    "symbol": "RELIANCE",
    "yfSymbol": "RELIANCE.NS",
    "exchange": "NSE",
    "companyName": "Reliance Industries Ltd",
    "sector": "Energy",
    "industry": "Oil & Gas / Conglomerate",
    "description": "Reliance Industries is India's largest private sector company with major operations in refining, petrochemicals, telecommunications (Jio), and retail.",
    "basePricePaise": 116441
  },
  {
    "symbol": "SBICARD",
    "yfSymbol": "SBICARD.NS",
    "exchange": "NSE",
    "companyName": "SBI Cards and Payment Services Ltd",
    "sector": "Financial Services",
    "industry": "Credit Cards & Payment Solutions",
    "description": "SBI Card is the second-largest credit card issuer in India.",
    "basePricePaise": 69000
  },
  {
    "symbol": "SBILIFE",
    "yfSymbol": "SBILIFE.NS",
    "exchange": "NSE",
    "companyName": "SBI Life Insurance Company Ltd",
    "sector": "Financial Services",
    "industry": "Life Insurance",
    "description": "SBI Life Insurance is one of the most trusted life insurance companies in India.",
    "basePricePaise": 165039
  },
  {
    "symbol": "SBIN",
    "yfSymbol": "SBIN.NS",
    "exchange": "NSE",
    "companyName": "State Bank of India",
    "sector": "Financial Services",
    "industry": "Public Sector Bank",
    "description": "State Bank of India is a Fortune 500 company and the largest public commercial bank in India with over 200 years of history and nationwide banking presence.",
    "basePricePaise": 96442
  },
  {
    "symbol": "SHRIRAMFIN",
    "yfSymbol": "SHRIRAMFIN.NS",
    "exchange": "NSE",
    "companyName": "Shriram Finance Ltd",
    "sector": "Financial Services",
    "industry": "NBFC",
    "description": "Shriram Finance is the largest retail NBFC in India offering commercial vehicle loans",
    "basePricePaise": 82842
  },
  {
    "symbol": "SIEMENS",
    "yfSymbol": "SIEMENS.NS",
    "exchange": "NSE",
    "companyName": "Siemens Ltd",
    "sector": "Capital Goods",
    "industry": "Industrial Automation & Power Grid",
    "description": "Siemens India is a technology company focused on industry and energy systems.",
    "basePricePaise": 331424
  },
  {
    "symbol": "SRF",
    "yfSymbol": "SRF.NS",
    "exchange": "NSE",
    "companyName": "SRF Ltd",
    "sector": "Consumer Goods",
    "industry": "Specialty Chemicals & Packaging",
    "description": "SRF Limited is a chemicals and packaging films conglomerate.",
    "basePricePaise": 233728
  },
  {
    "symbol": "SUNPHARMA",
    "yfSymbol": "SUNPHARMA.NS",
    "exchange": "NSE",
    "companyName": "Sun Pharmaceutical Industries Ltd",
    "sector": "Healthcare",
    "industry": "Pharmaceuticals",
    "description": "Sun Pharma is the world's fourth largest specialty generic pharmaceutical company, providing high-quality medicines to patients and doctors in 100+ countries.",
    "basePricePaise": 176620
  },
  {
    "symbol": "TATACOMM",
    "yfSymbol": "TATACOMM.NS",
    "exchange": "NSE",
    "companyName": "Tata Communications Ltd",
    "sector": "Information Technology",
    "industry": "Digital Infrastructure & Cloud",
    "description": "Tata Communications powers global cloud, mobility, and network connectivity.",
    "basePricePaise": 182000
  },
  {
    "symbol": "TATACONSUM",
    "yfSymbol": "TATACONSUM.NS",
    "exchange": "NSE",
    "companyName": "Tata Consumer Products Ltd",
    "sector": "Consumer Goods",
    "industry": "FMCG & Beverages",
    "description": "Tata Consumer Products unites the food and beverage interests of the Tata Group under one umbrella.",
    "basePricePaise": 102383
  },
  {
    "symbol": "TATAELXSI",
    "yfSymbol": "TATAELXSI.NS",
    "exchange": "NSE",
    "companyName": "Tata Elxsi Ltd",
    "sector": "Information Technology",
    "industry": "Design & Technology Services",
    "description": "Tata Elxsi provides premium design and technology services.",
    "basePricePaise": 378896
  },
  {
    "symbol": "TATAMOTORS",
    "yfSymbol": "TATAMOTORS.NS",
    "exchange": "NSE",
    "companyName": "Tata Motors Ltd",
    "sector": "Automobile",
    "industry": "Automotive",
    "description": "Tata Motors is a leading global automobile manufacturer of cars",
    "basePricePaise": 94000
  },
  {
    "symbol": "TATAPOWER",
    "yfSymbol": "TATAPOWER.NS",
    "exchange": "NSE",
    "companyName": "Tata Power Company Ltd",
    "sector": "Utilities",
    "industry": "Integrated Power & Renewable Energy",
    "description": "Tata Power is India largest integrated power and renewable energy utility.",
    "basePricePaise": 34391
  },
  {
    "symbol": "TATASTEEL",
    "yfSymbol": "TATASTEEL.NS",
    "exchange": "NSE",
    "companyName": "Tata Steel Ltd",
    "sector": "Metals & Mining",
    "industry": "Steel",
    "description": "Tata Steel is among the top global steel companies with an annual crude steel capacity of 35 million tonnes per annum.",
    "basePricePaise": 16772
  },
  {
    "symbol": "TCS",
    "yfSymbol": "TCS.NS",
    "exchange": "NSE",
    "companyName": "Tata Consultancy Services Ltd",
    "sector": "Information Technology",
    "industry": "IT Services",
    "description": "TCS is an IT services, consulting and business solutions organisation that has been partnering with many of the world's largest businesses in their transformations.",
    "basePricePaise": 249420
  },
  {
    "symbol": "TECHM",
    "yfSymbol": "TECHM.NS",
    "exchange": "NSE",
    "companyName": "Tech Mahindra Ltd",
    "sector": "Information Technology",
    "industry": "IT Services",
    "description": "Tech Mahindra offers innovative and customer-centric digital experiences",
    "basePricePaise": 177807
  },
  {
    "symbol": "TITAN",
    "yfSymbol": "TITAN.NS",
    "exchange": "NSE",
    "companyName": "Titan Company Ltd",
    "sector": "Consumer Goods",
    "industry": "Jewellery & Watches",
    "description": "Titan Company from the Tata Group is the undisputed leader in jewellery (Tanishq), watches (Titan, Fastrack), and lifestyle eyewear products.",
    "basePricePaise": 442458
  },
  {
    "symbol": "TORNTPHARM",
    "yfSymbol": "TORNTPHARM.NS",
    "exchange": "NSE",
    "companyName": "Torrent Pharmaceuticals Ltd",
    "sector": "Healthcare",
    "industry": "Cardiovascular & CNS Pharmaceuticals",
    "description": "Torrent Pharma is a pioneer in branded generic formulations.",
    "basePricePaise": 330000
  },
  {
    "symbol": "TRENT",
    "yfSymbol": "TRENT.NS",
    "exchange": "NSE",
    "companyName": "Trent Ltd",
    "sector": "Consumer Goods",
    "industry": "Apparel & Lifestyle Retail (Westside, Zudio)",
    "description": "Trent is Tata Group retail arm operating Westside and Zudio chains.",
    "basePricePaise": 300797
  },
  {
    "symbol": "TVSMOTOR",
    "yfSymbol": "TVSMOTOR.NS",
    "exchange": "NSE",
    "companyName": "TVS Motor Company Ltd",
    "sector": "Automobile",
    "industry": "Two & Three Wheelers",
    "description": "TVS Motor is a leading two- and three-wheeler manufacturer in India.",
    "basePricePaise": 421976
  },
  {
    "symbol": "ULTRACEMCO",
    "yfSymbol": "ULTRACEMCO.NS",
    "exchange": "NSE",
    "companyName": "UltraTech Cement Ltd",
    "sector": "Construction Materials",
    "industry": "Cement",
    "description": "UltraTech Cement is the largest manufacturer of grey cement, ready mix concrete and white cement in India, part of Aditya Birla Group.",
    "basePricePaise": 1117500
  },
  {
    "symbol": "VBL",
    "yfSymbol": "VBL.NS",
    "exchange": "NSE",
    "companyName": "Varun Beverages Ltd",
    "sector": "Consumer Goods",
    "industry": "Beverages & Soft Drinks Bottler",
    "description": "Varun Beverages is one of the largest franchisees of PepsiCo in the world.",
    "basePricePaise": 39982
  },
  {
    "symbol": "VEDL",
    "yfSymbol": "VEDL.NS",
    "exchange": "NSE",
    "companyName": "Vedanta Ltd",
    "sector": "Metals & Mining",
    "industry": "Diversified Natural Resources",
    "description": "Vedanta is a diversified metals and natural resources group.",
    "basePricePaise": 23557
  },
  {
    "symbol": "WIPRO",
    "yfSymbol": "WIPRO.NS",
    "exchange": "NSE",
    "companyName": "Wipro Ltd",
    "sector": "Information Technology",
    "industry": "IT Consulting & Services",
    "description": "Wipro is a leading technology services and consulting company focused on building innovative solutions addressing clients' complex digital transformation needs.",
    "basePricePaise": 19407
  },
  {
    "symbol": "ZOMATO",
    "yfSymbol": "ZOMATO.NS",
    "exchange": "NSE",
    "companyName": "Zomato Ltd",
    "sector": "Consumer Goods",
    "industry": "Food Delivery & Quick Commerce (Blinkit)",
    "description": "Zomato is an Indian food delivery and quick-commerce company.",
    "basePricePaise": 25500
  },
  {
    "symbol": "ZYDUSLIFE",
    "yfSymbol": "ZYDUSLIFE.NS",
    "exchange": "NSE",
    "companyName": "Zydus Lifesciences Ltd",
    "sector": "Healthcare",
    "industry": "Formulations & Biosimilars",
    "description": "Zydus Lifesciences is an innovative global life sciences company.",
    "basePricePaise": 121344
  }
];
