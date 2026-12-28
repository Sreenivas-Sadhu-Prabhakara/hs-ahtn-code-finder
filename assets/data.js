/* Starter classification data for the HS & AHTN code finder — the only data file in this tool.
   Codes are HS 2022 six-digit subheadings, which are identical worldwide (WCO Harmonized System).
   The 8-digit national line (ITC-HS in India, AHTN in ASEAN) is NOT listed here on purpose:
   pick it from the current official schedule. Plain-language text is ours, not the legal text.

   SCOPE — this is a deliberately partial subset: subheadings that small exporters in India and the
   Philippines most often ship, NOT the HS 2022 nomenclature, which runs to thousands of subheadings.
   The page states the exact count, counted from LINES by HSFinder.coverage() and never written by
   hand, and a search that finds nothing says so and points at the official nomenclature. Never pad
   this list with guessed codes: a wrong tariff line has consequences at the border.

   TO EXTEND — add one object to LINES per six-digit subheading, copied from the WCO nomenclature
   (https://www.wcoomd.org/en/topics/nomenclature/instrument-and-tools/hs-nomenclature-2022-edition.aspx)
   and the national schedule it appears in:
     { hs: "610910",      six digits, no dots — a real HS 2022 subheading
       d:  "T-shirts...", short legal-style heading text
       p:  "Cotton...",   plain words a non-specialist would search for
       k:  ["tee", ...],  search keywords, including common Hindi / Tagalog names
       a:  "Knitted?..." } the question that decides between this code and its neighbours
   Its first two digits need an entry in CHAPTERS: { t: short title, n: plain-language note }.
   `node --test` checks the shape, uniqueness, the chapter link, and that the page and README state
   the real count — so growing this list makes the tests, not the prose, tell you what to update. */
(function (root) {
  "use strict";

  // Chapter titles are shortened; notes are plain-language pointers, not the legal chapter notes.
  var CHAPTERS = {
    "03": { t: "Fish, crustaceans and other aquatic invertebrates", n: "Covers fish and seafood that are live, fresh, chilled, frozen, dried, salted, in brine or smoked. Once cooked or otherwise prepared (canned tuna, breaded shrimp) the goods usually move to Chapter 16." },
    "04": { t: "Dairy produce, eggs, natural honey", n: "Natural honey is here (0409). Artificial honey and honey-based preparations go elsewhere (Chapter 17 or 21)." },
    "07": { t: "Edible vegetables, roots and tubers", n: "Fresh, chilled, frozen or dried vegetables. Vegetables that are cooked, pickled or otherwise preserved usually move to Chapter 20." },
    "08": { t: "Edible fruit and nuts", n: "Fresh, chilled, frozen or dried fruit and nuts. Fruit that is cooked, sugared, candied or otherwise prepared beyond drying or freezing usually moves to Chapter 20 — read the Chapter 8 notes before deciding." },
    "09": { t: "Coffee, tea, maté and spices", n: "A mixture of spices from the same heading stays in that heading; a mixture of spices from different headings (0904–0910), such as curry powder or masala blends, goes to 0910 (see Note 1 to Chapter 9). Adding other ingredients can move a mix to Chapter 21." },
    "10": { t: "Cereals", n: "Grains in the grain — rice, wheat, maize. Rice is split by processing stage: in the husk (paddy), husked (brown), semi-milled or wholly milled, broken." },
    "13": { t: "Lac; gums, resins and other vegetable saps and extracts", n: "Natural lac, gums and resins and vegetable extracts." },
    "15": { t: "Animal, vegetable or microbial fats and oils", n: "Coconut (copra) oil is split into crude and other (refined) oil. Edible blends and margarine are in 1517." },
    "16": { t: "Preparations of meat, fish or crustaceans", n: "Prepared or preserved fish and seafood — canned tuna, sardines, cooked shrimp — as well as sausages and other meat preparations." },
    "17": { t: "Sugars and sugar confectionery", n: "Sugar confectionery not containing cocoa (sweets, candies) is in 1704. Chocolate goes to Chapter 18." },
    "19": { t: "Preparations of cereals, flour, starch or milk; bakers' wares", n: "Bread, biscuits, cakes, pasta and breakfast cereals." },
    "20": { t: "Preparations of vegetables, fruit, nuts", n: "Fruit and vegetables that are cooked, sugared, pickled, made into jam or juice, or otherwise preserved. Fruit juices are in 2009." },
    "21": { t: "Miscellaneous edible preparations", n: "Sauces, condiments, soups, instant mixes and food preparations not covered elsewhere." },
    "22": { t: "Beverages, spirits and vinegar", n: "Waters, soft drinks, beer, wine and spirits. Fruit juices are not here — they are in 2009." },
    "30": { t: "Pharmaceutical products", n: "Medicaments in measured doses or packed for retail sale are in 3004. Food supplements are often in Chapter 21 instead — check the chapter notes." },
    "33": { t: "Essential oils, perfumery, cosmetic or toilet preparations", n: "Essential oils (3301), perfumes (3303), make-up and skin care (3304), hair preparations (3305)." },
    "34": { t: "Soap, washing and polishing preparations, candles", n: "Soap for toilet use (bars, cakes) is in 3401. Liquid hand wash is classified differently from bar soap — read the heading text." },
    "39": { t: "Plastics and articles thereof", n: "Primary forms, sheets, and articles of plastics. Plastic bags are in 3923; plastic tableware and kitchenware in 3924." },
    "42": { t: "Articles of leather; handbags, travel goods", n: "Heading 4202 covers handbags, wallets, luggage and similar containers made of leather, plastics, textiles and other listed materials — the outer surface decides the subheading." },
    "44": { t: "Wood and articles of wood", n: "Wooden articles not covered by a more specific chapter. Wooden furniture is not here — it is in Chapter 94." },
    "46": { t: "Manufactures of straw, esparto or other plaiting materials; basketwork", n: "Mats (4601) and basketwork (4602) of bamboo, rattan, buri, pandan, water hyacinth and similar plaiting materials. The plaiting material decides the subheading." },
    "48": { t: "Paper and paperboard; articles thereof", n: "Cartons, boxes and cases of corrugated paper are in 4819." },
    "53": { t: "Other vegetable textile fibres", n: "Coir (coconut fibre) and abaca fibre are in 5305. Yarn and fabric of these fibres are in later headings of this chapter." },
    "57": { t: "Carpets and other textile floor coverings", n: "Split by method of manufacture — knotted, woven, tufted, felt — and then by fibre." },
    "61": { t: "Apparel, knitted or crocheted", n: "Only knitted or crocheted garments. If the fabric is woven (not knitted), the garment is in Chapter 62 instead. Within the chapter, fibre content (cotton, synthetic) decides the subheading." },
    "62": { t: "Apparel, not knitted or crocheted", n: "Woven garments. Knitted garments go to Chapter 61. Fibre content decides the subheading." },
    "63": { t: "Other made up textile articles", n: "Household textiles — bed linen, table linen, towels, curtains — and worn clothing. Split by item, then by fibre and whether printed or knitted." },
    "64": { t: "Footwear, gaiters", n: "Footwear is classified by the material of the outer sole and the upper — e.g. rubber/plastic soles with leather uppers, or with textile uppers." },
    "67": { t: "Prepared feathers; artificial flowers; articles of human hair", n: "Artificial flowers, foliage and fruit are in 6702." },
    "69": { t: "Ceramic products", n: "Tableware is split by porcelain/china (6911) versus other ceramics such as stoneware and earthenware (6912)." },
    "71": { t: "Pearls, precious stones, precious metals, jewellery", n: "Real jewellery of precious metal is in 7113; imitation (fashion) jewellery is in 7117. Diamonds are in 7102, split by industrial and non-industrial, worked and unworked." },
    "73": { t: "Articles of iron or steel", n: "Stainless steel kitchenware and tableware is in 7323. Screws and bolts are in 7318." },
    "76": { t: "Aluminium and articles thereof", n: "Aluminium table and kitchen articles are in 7615." },
    "84": { t: "Machinery and mechanical appliances; parts", n: "Section XVI notes apply: a part suitable for use solely or principally with one machine is generally classified with that machine. Electrical goods are often in Chapter 85 — check both." },
    "85": { t: "Electrical machinery and equipment; parts", n: "Section XVI notes apply. Solar panels, cables, phones and other electrical goods. Machines that are mainly mechanical are often in Chapter 84 — check both." },
    "87": { t: "Vehicles other than railway; parts", n: "Parts and accessories of motor vehicles are in 8708 only if they are not covered more specifically elsewhere (many engine and electrical parts go to Chapters 84 and 85)." },
    "94": { t: "Furniture; bedding; lamps; prefabricated buildings", n: "Furniture of any material. Within 9403 the material decides the subheading (wood, bamboo, rattan, metal, plastics)." },
    "95": { t: "Toys, games and sports requisites", n: "Toys (9503), festive and carnival articles such as Christmas decorations (9505), sports equipment (9506)." },
    "96": { t: "Miscellaneous manufactured articles", n: "Brooms and brushes are in 9603; brooms of twigs or other vegetable materials bound together are in 9603.10." }
  };

  // One entry per HS 2022 six-digit subheading — see the file header for the shape and how to extend.
  var LINES = [
    { hs: "030617", d: "Other shrimps and prawns, frozen", p: "Frozen shrimp or prawns (not cold-water species)", k: ["shrimp", "prawn", "hipon", "jhinga", "vannamei", "tiger", "frozen", "seafood"], a: "Cooked, breaded or canned? Then Chapter 16. Cold-water shrimp (Pandalus, Crangon)? Then 0306.16." },
    { hs: "160414", d: "Prepared or preserved tunas, skipjack and bonito", p: "Canned or pouched tuna", k: ["tuna", "canned", "tinned", "skipjack", "bonito", "tulingan", "seafood"], a: "Raw frozen tuna loins are Chapter 3, not here." },
    { hs: "040900", d: "Natural honey", p: "Natural honey", k: ["honey", "pulot", "shahad", "madhu"], a: "Honey with added flavours or mixed with other ingredients may move to Chapter 17 or 21." },
    { hs: "070310", d: "Onions and shallots, fresh or chilled", p: "Fresh onions and shallots", k: ["onion", "shallot", "pyaz", "pyaaz", "sibuyas", "fresh", "vegetable"], a: "Dried or powdered onion is classified separately (0712)." },
    { hs: "080111", d: "Coconuts, desiccated", p: "Desiccated (dried, grated) coconut", k: ["coconut", "desiccated", "niyog", "nariyal", "grated", "dried"], a: "Fresh coconut in the inner shell is 0801.12; coconut oil is 1513." },
    { hs: "080112", d: "Coconuts, in the inner shell (endocarp)", p: "Fresh coconuts in the inner shell", k: ["coconut", "niyog", "nariyal", "fresh", "whole", "husked"], a: "Desiccated coconut is 0801.11." },
    { hs: "080131", d: "Cashew nuts, in shell", p: "Raw cashew nuts in shell", k: ["cashew", "kaju", "kasoy", "raw", "rcn", "nut"], a: "Shelled cashew kernels are 0801.32." },
    { hs: "080132", d: "Cashew nuts, shelled", p: "Cashew kernels (shelled)", k: ["cashew", "kaju", "kasoy", "kernel", "shelled", "nut"], a: "Roasted, salted or flavoured cashews are prepared nuts — usually 2008.19." },
    { hs: "200819", d: "Nuts and other seeds, otherwise prepared or preserved (other than ground-nuts)", p: "Roasted, salted, flavoured nuts and nut mixes", k: ["roasted", "salted", "flavoured", "flavored", "nut", "cashew", "kaju", "kasoy", "almond", "mix", "snack"], a: "Plain shelled nuts are Chapter 8." },
    { hs: "080390", d: "Bananas, fresh or dried (other than plantains)", p: "Bananas (fresh or dried)", k: ["banana", "saging", "kela", "cavendish", "fresh", "fruit"], a: "Plantains (cooking bananas) are 0803.10. Banana chips that are fried are prepared — Chapter 20." },
    { hs: "080430", d: "Pineapples, fresh or dried", p: "Fresh or dried pineapples", k: ["pineapple", "pinya", "ananas", "fresh", "fruit"], a: "Canned pineapple is 2008.20; pineapple juice is 2009.41/2009.49." },
    { hs: "080450", d: "Guavas, mangoes and mangosteens, fresh or dried", p: "Fresh or dried mangoes, guavas, mangosteens", k: ["mango", "mangga", "aam", "alphonso", "guava", "bayabas", "mangosteen", "dried", "fresh", "fruit"], a: "Dried mango with added sugar may be a prepared fruit (Chapter 20) — check Chapter 8 notes on what drying may include." },
    { hs: "200820", d: "Pineapples, otherwise prepared or preserved", p: "Canned or preserved pineapple", k: ["pineapple", "pinya", "canned", "tinned", "preserved", "syrup", "fruit"], a: "Fresh pineapple is 0804.30." },
    { hs: "200941", d: "Pineapple juice, of a Brix value not exceeding 20", p: "Pineapple juice (Brix 20 or less)", k: ["pineapple", "pinya", "juice"], a: "Brix above 20 (concentrate) is 2009.49." },
    { hs: "090111", d: "Coffee, not roasted, not decaffeinated", p: "Green (unroasted) coffee beans", k: ["coffee", "kape", "green", "beans", "arabica", "robusta", "unroasted"], a: "Roasted coffee is 0901.21; instant coffee is 2101." },
    { hs: "090121", d: "Coffee, roasted, not decaffeinated", p: "Roasted coffee (beans or ground)", k: ["coffee", "kape", "roasted", "ground", "beans", "barako"], a: "Instant / soluble coffee and coffee extracts are 2101." },
    { hs: "090230", d: "Black tea (fermented) and partly fermented tea, in packings not exceeding 3 kg", p: "Black tea in small packs (3 kg or less)", k: ["tea", "chai", "black", "assam", "darjeeling", "packet", "retail"], a: "Bulk black tea over 3 kg per pack is 0902.40; green tea is 0902.10/0902.20." },
    { hs: "090240", d: "Other black tea (fermented) and other partly fermented tea", p: "Black tea in bulk (over 3 kg packs)", k: ["tea", "chai", "black", "bulk", "assam", "darjeeling", "nilgiri"], a: "Packs of 3 kg or less are 0902.30." },
    { hs: "090411", d: "Pepper of the genus Piper, neither crushed nor ground", p: "Whole black pepper", k: ["pepper", "black", "kali", "mirch", "paminta", "whole", "spice"], a: "Crushed or ground pepper is 0904.12." },
    { hs: "090412", d: "Pepper of the genus Piper, crushed or ground", p: "Ground black pepper", k: ["pepper", "black", "kali", "mirch", "paminta", "ground", "powder", "spice"], a: "Whole pepper is 0904.11." },
    { hs: "090421", d: "Fruits of the genus Capsicum or Pimenta, dried, neither crushed nor ground", p: "Dried whole chillies", k: ["chilli", "chili", "mirchi", "lal", "sili", "dried", "whole", "capsicum", "spice"], a: "Chilli powder is 0904.22; fresh chillies are Chapter 7." },
    { hs: "090422", d: "Fruits of the genus Capsicum or Pimenta, crushed or ground", p: "Chilli powder / crushed chilli", k: ["chilli", "chili", "mirchi", "lal", "sili", "powder", "ground", "crushed", "flakes", "spice"], a: "Whole dried chillies are 0904.21." },
    { hs: "090831", d: "Cardamoms, neither crushed nor ground", p: "Whole cardamom", k: ["cardamom", "elaichi", "spice", "whole"], a: "Crushed or ground cardamom is 0908.32." },
    { hs: "091011", d: "Ginger, neither crushed nor ground", p: "Dried whole ginger", k: ["ginger", "adrak", "sonth", "luya", "spice", "dried"], a: "Fresh ginger is also in 0910.11. Ground ginger is 0910.12." },
    { hs: "091030", d: "Turmeric (curcuma)", p: "Turmeric (whole or powder)", k: ["turmeric", "haldi", "luyang", "dilaw", "curcuma", "spice", "powder"], a: "Curcumin extracts are not here — they are chemical or vegetable extracts." },
    { hs: "091091", d: "Mixtures referred to in Note 1(b) to Chapter 9", p: "Spice blends — curry powder, garam masala", k: ["curry", "masala", "garam", "spice", "mix", "blend", "powder"], a: "If the blend has salt, flour or other non-spice ingredients giving it the character of a seasoning, it may be 2103.90." },
    { hs: "100610", d: "Rice in the husk (paddy or rough)", p: "Paddy (rice in the husk)", k: ["rice", "paddy", "palay", "dhan", "husk"], a: "Milled rice is 1006.30; broken rice is 1006.40." },
    { hs: "100630", d: "Semi-milled or wholly milled rice, whether or not polished or glazed", p: "Milled rice (white rice, basmati, non-basmati)", k: ["rice", "bigas", "chawal", "basmati", "milled", "white", "sona", "masoori"], a: "Husked (brown) rice is 1006.20; broken rice is 1006.40. India's ITC-HS splits basmati and non-basmati at 8 digits." },
    { hs: "130190", d: "Lac; natural gums, resins, gum-resins and oleoresins — other than gum arabic", p: "Lac, shellac and other natural gums and resins", k: ["lac", "shellac", "gum", "resin", "lakh"], a: "Gum arabic is 1301.20." },
    { hs: "151311", d: "Coconut (copra) oil, crude", p: "Crude coconut oil", k: ["coconut", "oil", "copra", "crude", "niyog", "nariyal", "langis"], a: "Refined or virgin coconut oil is generally 1513.19 — check the national line." },
    { hs: "151319", d: "Coconut (copra) oil and its fractions, other than crude", p: "Refined or virgin coconut oil", k: ["coconut", "oil", "virgin", "vco", "refined", "niyog", "nariyal", "langis"], a: "Crude oil is 1513.11." },
    { hs: "170490", d: "Sugar confectionery not containing cocoa, other than chewing gum", p: "Sweets and candies without chocolate", k: ["candy", "sweets", "confectionery", "toffee", "pastillas", "kendi", "mithai"], a: "Chocolate goods are Chapter 18. Some Indian milk sweets may be Chapter 4 or 21 — check the composition." },
    { hs: "190531", d: "Sweet biscuits", p: "Sweet biscuits and cookies", k: ["biscuit", "cookie", "sweet", "bakery"], a: "Crackers and unsweetened biscuits are elsewhere in 1905." },
    { hs: "190590", d: "Bread, pastry, cakes and other bakers' wares — other", p: "Other bakery products (cakes, breads, snacks)", k: ["bread", "cake", "pastry", "bakery", "rusk", "khakhra", "papad", "otap", "hopia"], a: "Read 1905 subheadings first — crispbread, gingerbread, sweet biscuits and waffles have their own codes." },
    { hs: "210320", d: "Tomato ketchup and other tomato sauces", p: "Tomato ketchup and tomato sauces", k: ["ketchup", "tomato", "sauce"], a: "Banana ketchup is not a tomato sauce — usually 2103.90." },
    { hs: "210390", d: "Sauces and preparations therefor; mixed condiments and seasonings — other", p: "Other sauces, pickles pastes, seasonings, banana ketchup", k: ["sauce", "condiment", "seasoning", "banana", "ketchup", "chutney", "bagoong", "patis", "vinegar", "paste", "masala"], a: "Soy sauce is 2103.10; tomato sauces 2103.20; mustard 2103.30. Vinegar itself is 2209." },
    { hs: "210690", d: "Food preparations not elsewhere specified — other", p: "Other food preparations (instant mixes, supplements)", k: ["food", "preparation", "instant", "mix", "supplement", "premix"], a: "This is a residual code — rule out more specific headings first (GIR 3(a))." },
    { hs: "220840", d: "Rum and other spirits obtained by distilling fermented sugar-cane products", p: "Rum", k: ["rum", "spirit", "liquor", "tanduay", "alcohol"], a: "Whisky is 2208.30; gin 2208.50." },
    { hs: "300490", d: "Medicaments in measured doses or retail packing — other", p: "Medicines in doses or retail packs (other)", k: ["medicine", "medicament", "drug", "tablet", "capsule", "pharma", "ayurvedic", "herbal", "gamot"], a: "Antibiotic, hormone, alkaloid and vitamin preparations have their own 3004 subheadings — check those first." },
    { hs: "330129", d: "Essential oils other than those of citrus fruit — other", p: "Essential oils (non-citrus)", k: ["essential", "oil", "aroma", "lemongrass", "sandalwood", "eucalyptus", "citronella", "attar"], a: "Peppermint oil is 3301.24; other mints 3301.25. Citrus oils are 3301.1x." },
    { hs: "330499", d: "Beauty or make-up preparations and skin-care preparations — other", p: "Skin-care creams, lotions and other cosmetics", k: ["cosmetic", "cream", "lotion", "skincare", "skin", "beauty", "moisturiser", "moisturizer", "sunscreen"], a: "Lip make-up 3304.10; eye make-up 3304.20; powders 3304.91." },
    { hs: "330510", d: "Shampoos", p: "Shampoo", k: ["shampoo", "hair"], a: "Hair oils and other hair preparations are 3305.90." },
    { hs: "340111", d: "Soap and organic surface-active products in bars or cakes, for toilet use", p: "Toilet soap bars (bath soap)", k: ["soap", "bar", "bath", "toilet", "sabon", "sabun", "handmade"], a: "Laundry soap bars are 3401.19. Liquid hand wash is generally 3401.30." },
    { hs: "392321", d: "Sacks and bags (including cones) of polymers of ethylene", p: "Polyethylene bags and sacks", k: ["bag", "plastic", "polyethylene", "pe", "ldpe", "hdpe", "sack", "pouch"], a: "Woven polypropylene sacks are often 6305 (textile) — check the material form." },
    { hs: "392410", d: "Tableware and kitchenware of plastics", p: "Plastic plates, cups and kitchenware", k: ["plastic", "tableware", "kitchenware", "plate", "cup", "container", "melamine"], a: "Plastic household articles other than tableware are 3924.90." },
    { hs: "420221", d: "Handbags, with outer surface of leather or composition leather", p: "Leather handbags", k: ["handbag", "bag", "purse", "leather", "ladies"], a: "Textile or plastic-sheeting handbags are 4202.22; wallets are 4202.3x." },
    { hs: "420222", d: "Handbags, with outer surface of sheeting of plastics or of textile materials", p: "Fabric, jute or plastic handbags", k: ["handbag", "bag", "tote", "jute", "fabric", "canvas", "textile", "plastic", "purse"], a: "Leather handbags are 4202.21. Shopping bags of jute may be 4202.22 or 6305 depending on the article — check." },
    { hs: "420310", d: "Articles of apparel, of leather or of composition leather", p: "Leather garments (jackets, coats)", k: ["leather", "jacket", "coat", "apparel", "garment"], a: "Leather gloves are 4203.2x; leather belts 4203.30." },
    { hs: "460129", d: "Mats, matting and screens of vegetable plaiting materials — other than bamboo or rattan", p: "Mats of buri, pandan, sea-grass and similar", k: ["mat", "banig", "pandan", "buri", "seagrass", "chatai", "plaited", "woven"], a: "Bamboo mats are 4601.21; rattan mats 4601.22." },
    { hs: "460211", d: "Basketwork and wickerwork of bamboo", p: "Bamboo baskets and wickerwork", k: ["basket", "bamboo", "wicker", "kawayan", "handicraft"], a: "Rattan basketwork is 4602.12; other vegetable materials 4602.19." },
    { hs: "460212", d: "Basketwork and wickerwork of rattan", p: "Rattan baskets and wickerwork", k: ["basket", "rattan", "yantok", "cane", "wicker", "handicraft"], a: "Rattan furniture is Chapter 94, not here." },
    { hs: "460219", d: "Basketwork and wickerwork of other vegetable materials", p: "Baskets of abaca, water hyacinth, buri, sea-grass etc.", k: ["basket", "abaca", "hyacinth", "buri", "seagrass", "wicker", "handicraft", "jute"], a: "Bamboo is 4602.11; rattan 4602.12." },
    { hs: "481910", d: "Cartons, boxes and cases, of corrugated paper or paperboard", p: "Corrugated cartons and boxes", k: ["carton", "box", "corrugated", "packaging", "paperboard"], a: "Folding cartons of non-corrugated board are 4819.20." },
    { hs: "530500", d: "Coconut, abaca, ramie and other vegetable textile fibres — raw or processed but not spun", p: "Coir fibre, abaca (Manila hemp) fibre", k: ["coir", "coconut", "fibre", "fiber", "abaca", "hemp", "manila", "ramie"], a: "Coir yarn is 5308; coir mats and matting are Chapter 57." },
    { hs: "570110", d: "Carpets and other textile floor coverings, knotted, of wool or fine animal hair", p: "Hand-knotted woollen carpets", k: ["carpet", "rug", "knotted", "wool", "woollen", "handmade", "dari"], a: "Woven (not knotted) carpets are 5702; tufted carpets are 5703." },
    { hs: "610910", d: "T-shirts, singlets and other vests, knitted or crocheted, of cotton", p: "Cotton T-shirts and vests (knitted)", k: ["tshirt", "t", "shirt", "tee", "vest", "singlet", "cotton", "knitted", "banian", "sando"], a: "Knitted fabric? Yes → here. Woven? → Chapter 62. Synthetic fibre T-shirts are 6109.90." },
    { hs: "610990", d: "T-shirts, singlets and other vests, knitted or crocheted, of other textile materials", p: "Polyester and other non-cotton T-shirts (knitted)", k: ["tshirt", "t", "shirt", "tee", "polyester", "synthetic", "dri", "fit", "knitted", "jersey"], a: "Cotton T-shirts are 6109.10." },
    { hs: "610510", d: "Men's or boys' shirts, knitted or crocheted, of cotton", p: "Men's knitted cotton shirts (e.g. polo shirts)", k: ["shirt", "polo", "men", "boys", "knitted", "cotton"], a: "Woven men's cotton shirts are 6205.20." },
    { hs: "620520", d: "Men's or boys' shirts, not knitted or crocheted, of cotton", p: "Men's woven cotton shirts", k: ["shirt", "men", "boys", "woven", "cotton", "formal", "barong", "kurta"], a: "Knitted shirts are 6105. A long kurta may classify differently — check against the garment's features." },
    { hs: "620442", d: "Women's or girls' dresses, not knitted or crocheted, of cotton", p: "Women's woven cotton dresses", k: ["dress", "women", "girls", "ladies", "cotton", "woven", "frock"], a: "Knitted dresses are 6104.4x. Synthetic-fibre woven dresses are 6204.43." },
    { hs: "630221", d: "Bed linen, printed, of cotton (not knitted)", p: "Printed cotton bedsheets and pillow covers", k: ["bed", "linen", "bedsheet", "sheet", "pillow", "cover", "printed", "cotton", "kumot"], a: "Unprinted cotton bed linen is 6302.31; knitted bed linen 6302.10." },
    { hs: "630260", d: "Toilet linen and kitchen linen, of terry towelling or similar terry fabrics, of cotton", p: "Cotton terry towels", k: ["towel", "terry", "bath", "kitchen", "cotton", "tuwalya"], a: "Non-terry cotton towels and kitchen linen are 6302.91." },
    { hs: "691200", d: "Ceramic tableware, kitchenware, other household and toilet articles, other than of porcelain or china", p: "Stoneware and earthenware tableware, pottery", k: ["ceramic", "pottery", "stoneware", "earthenware", "terracotta", "tableware", "mug", "plate", "palayok"], a: "Porcelain or bone china tableware is 6911.10." },
    { hs: "710239", d: "Diamonds, non-industrial, other than unworked or simply sawn, cleaved or bruted", p: "Cut and polished diamonds", k: ["diamond", "polished", "cut", "cpd", "gem"], a: "Rough diamonds are 7102.31. Lab-grown diamonds are classified separately — check the current HS and national notes." },
    { hs: "711311", d: "Articles of jewellery of silver", p: "Silver jewellery", k: ["jewellery", "jewelry", "silver", "chandi", "pilak", "ornament"], a: "Gold and other precious metal jewellery is 7113.19; imitation jewellery 7117." },
    { hs: "711319", d: "Articles of jewellery of other precious metal (e.g. gold)", p: "Gold jewellery", k: ["jewellery", "jewelry", "gold", "sona", "ginto", "ornament"], a: "Gold-plated base metal jewellery is imitation jewellery — 7117." },
    { hs: "711719", d: "Imitation jewellery of base metal — other than cuff-links and studs", p: "Fashion / imitation jewellery of base metal", k: ["imitation", "fashion", "jewellery", "jewelry", "artificial", "brass", "plated", "costume"], a: "Imitation jewellery of beads, shells, glass or plastics is 7117.90." },
    { hs: "711790", d: "Imitation jewellery — other (not of base metal)", p: "Beaded, shell, wooden or glass fashion jewellery", k: ["imitation", "fashion", "jewellery", "jewelry", "bead", "shell", "glass", "wooden", "thread", "costume"], a: "Base-metal imitation jewellery is 7117.1x." },
    { hs: "731815", d: "Other screws and bolts, of iron or steel, whether or not with nuts or washers", p: "Steel screws and bolts", k: ["screw", "bolt", "fastener", "steel", "iron", "hardware"], a: "Nuts are 7318.16; washers 7318.21/22; wood screws 7318.12." },
    { hs: "732393", d: "Table, kitchen or other household articles, of stainless steel", p: "Stainless steel utensils and kitchenware", k: ["stainless", "steel", "utensil", "kitchenware", "tableware", "bartan", "plate", "tiffin", "bottle"], a: "Cutlery (spoons, knives) is Chapter 82, not here." },
    { hs: "761510", d: "Table, kitchen or other household articles of aluminium, and parts thereof", p: "Aluminium utensils and kitchenware", k: ["aluminium", "aluminum", "utensil", "kitchenware", "pot", "pan", "cookware"], a: "Aluminium sanitary ware is 7615.20." },
    { hs: "841451", d: "Table, floor, wall, window, ceiling or roof fans, with a self-contained electric motor of an output not exceeding 125 W", p: "Electric fans (125 W or less)", k: ["fan", "ceiling", "table", "electric", "pedestal", "bentilador"], a: "Industrial fans above 125 W are 8414.59." },
    { hs: "851713", d: "Smartphones", p: "Smartphones", k: ["smartphone", "phone", "mobile", "cellphone", "handset"], a: "Other mobile phones (feature phones) are 8517.14." },
    { hs: "854143", d: "Photovoltaic cells assembled in modules or made up into panels", p: "Solar PV modules / panels", k: ["solar", "panel", "module", "photovoltaic", "pv"], a: "Unassembled cells are 8541.42; inverters are 8504." },
    { hs: "854442", d: "Other electric conductors, for a voltage not exceeding 1 000 V, fitted with connectors", p: "Cables with connectors (up to 1000 V)", k: ["cable", "wire", "connector", "harness", "lead", "electric"], a: "Without connectors is 8544.49. Vehicle wiring sets are 8544.30." },
    { hs: "870830", d: "Brakes and servo-brakes; parts thereof (of motor vehicles)", p: "Brakes and brake parts for motor vehicles", k: ["brake", "pad", "shoe", "disc", "auto", "automotive", "vehicle", "part"], a: "Make sure the part is for vehicles of 8701–8705." },
    { hs: "870899", d: "Parts and accessories of motor vehicles — other", p: "Other motor vehicle parts", k: ["auto", "automotive", "vehicle", "car", "part", "component", "spare", "accessory"], a: "Residual code. Engine parts (8409), electrical parts (8511, 8512) and many others are classified elsewhere — rule those out first." },
    { hs: "940360", d: "Other wooden furniture", p: "Wooden furniture (other than office/kitchen/bedroom-specific)", k: ["furniture", "wood", "wooden", "table", "chair", "cabinet", "teak", "mango", "sheesham", "narra"], a: "Wooden seats are 9401; wooden kitchen furniture 9403.40; bedroom furniture 9403.50." },
    { hs: "940382", d: "Furniture of bamboo", p: "Bamboo furniture", k: ["furniture", "bamboo", "kawayan", "table", "cabinet"], a: "Bamboo seats (chairs, sofas) are in 9401." },
    { hs: "940383", d: "Furniture of rattan", p: "Rattan furniture", k: ["furniture", "rattan", "yantok", "cane", "table", "cabinet"], a: "Rattan seats (chairs, sofas) are in 9401." },
    { hs: "950300", d: "Toys; scale models; puzzles", p: "Toys, dolls, puzzles, scale models", k: ["toy", "doll", "puzzle", "model", "laruan", "khilona", "wooden"], a: "Video game consoles are 9504; sports goods 9506." },
    { hs: "950510", d: "Articles for Christmas festivities", p: "Christmas decorations (parol, ornaments)", k: ["christmas", "parol", "lantern", "ornament", "decoration", "xmas", "festive"], a: "Other festive and carnival articles are 9505.90; electric lighting sets may be Chapter 94 — check." },
    { hs: "670290", d: "Artificial flowers, foliage and fruit — of other materials (not plastics)", p: "Artificial flowers of paper, fabric, capiz etc.", k: ["artificial", "flower", "paper", "fabric", "decor", "bulaklak"], a: "Artificial flowers of plastics are 6702.10." },
    { hs: "960310", d: "Brooms and brushes of twigs or other vegetable materials bound together", p: "Brooms of grass, twigs or coconut midrib", k: ["broom", "walis", "jhadu", "tambo", "tingting", "grass", "coconut"], a: "Brooms with plastic or other non-vegetable bristles, and other brushes, are elsewhere in 9603." }
  ];

  // Trade agreements by origin and destination group. Names only — rates and origin rules: check current rules.
  var AGREEMENTS = {
    IN: [
      { dest: "ASEAN members (incl. Philippines)", fta: "ASEAN–India Trade in Goods Agreement (AITIGA)", proof: "Certificate of origin under AITIGA (Form AI)" },
      { dest: "Japan", fta: "India–Japan Comprehensive Economic Partnership Agreement (CEPA)", proof: "Certificate of origin under the CEPA" },
      { dest: "South Korea", fta: "India–Korea Comprehensive Economic Partnership Agreement (CEPA)", proof: "Certificate of origin under the CEPA" },
      { dest: "United Arab Emirates", fta: "India–UAE Comprehensive Economic Partnership Agreement (CEPA)", proof: "Certificate of origin under the CEPA" },
      { dest: "Australia", fta: "India–Australia Economic Cooperation and Trade Agreement (ECTA)", proof: "Certificate of origin under the ECTA" },
      { dest: "Sri Lanka", fta: "India–Sri Lanka Free Trade Agreement (ISFTA)", proof: "Certificate of origin under the ISFTA" },
      { dest: "SAARC members", fta: "Agreement on South Asian Free Trade Area (SAFTA)", proof: "Certificate of origin under SAFTA" },
      { dest: "Mauritius", fta: "India–Mauritius Comprehensive Economic Cooperation and Partnership Agreement (CECPA)", proof: "Certificate of origin under the CECPA" },
      { dest: "EFTA (Switzerland, Norway, Iceland, Liechtenstein)", fta: "India–EFTA Trade and Economic Partnership Agreement (TEPA)", proof: "Origin proof as the TEPA specifies — check current rules" },
      // In force 2026; sources in README. Not modelled beyond the name: product rules and rates are the schedule's.
      { dest: "Oman", fta: "India–Oman Comprehensive Economic Partnership Agreement (CEPA)", from: "2026-06-01", proof: "Origin proof as the CEPA specifies — check the product rule and the tariff schedule" },
      { dest: "United Kingdom", fta: "India–UK Comprehensive Economic and Trade Agreement (CETA)", from: "2026-07-15", proof: "Origin proof as the CETA specifies — check the product rule and the tariff schedule" },
      { dest: "New Zealand", fta: "India–New Zealand Free Trade Agreement", from: "2026-10-20", proof: "Origin proof as the FTA specifies — check the product rule and the tariff schedule" }
    ],
    PH: [
      { dest: "ASEAN members", fta: "ASEAN Trade in Goods Agreement (ATIGA)", proof: "ATIGA Form D (e-Form D) or self-certification where allowed" },
      { dest: "China", fta: "ASEAN–China Free Trade Area (ACFTA)", proof: "Form E" },
      { dest: "South Korea", fta: "ASEAN–Korea Free Trade Area (AKFTA); Philippines–Korea FTA — reported in force from 31 December 2024, not confirmed from an official page: check", proof: "Form AK (AKFTA); the Philippines–Korea FTA's own origin proof if you use that one" },
      { dest: "Japan", fta: "ASEAN–Japan CEP (AJCEP) or Philippines–Japan EPA (PJEPA)", proof: "Form AJ (AJCEP) or the PJEPA certificate of origin" },
      { dest: "India", fta: "ASEAN–India Trade in Goods Agreement (AITIGA)", proof: "Form AI" },
      { dest: "Australia / New Zealand", fta: "ASEAN–Australia–New Zealand FTA (AANZFTA)", proof: "AANZFTA certificate of origin or as the agreement allows" },
      { dest: "RCEP members", fta: "Regional Comprehensive Economic Partnership (RCEP)", proof: "RCEP certificate of origin or declaration as allowed" },
      { dest: "EFTA (Switzerland, Norway, Iceland, Liechtenstein)", fta: "Philippines–EFTA Free Trade Agreement", proof: "Origin proof as the FTA specifies — check current rules" },
      { dest: "European Union", fta: "EU GSP+ (unilateral preference, not an FTA) — check the Philippines' current status", proof: "Registered Exporter (REX) statement on origin" }
    ]
  };

  // RoDTEP is notified only for a Let Export Order dated up to this day: DGFT Notification 41/2026-27
  // (30 Sep 2026); CBIC Circular 55/2026-Customs (10 Dec 2026) makes the LEO date decide. No extension
  // found on 29 Dec 2026. Move it when DGFT notifies one.
  var RODTEP = { notifiedTo: "2026-12-31", source: "DGFT Notification 41/2026-27; CBIC Circular 55/2026-Customs" };

  var api = { CHAPTERS: CHAPTERS, LINES: LINES, AGREEMENTS: AGREEMENTS, RODTEP: RODTEP };
  root.HSDATA = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
