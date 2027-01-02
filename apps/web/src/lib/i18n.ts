import { type Lang, languages } from "@sohala/shared";
import { phrases } from "./phrases";

export { type Lang, languages };

export const languageNames: Record<Lang, string> = {
	en: "English",
	mr: "मराठी",
	hi: "हिन्दी",
};

const messages = {
	en: {
		homeTitle: "wedding outfits on rent",
		homeDescription:
			"House of Sohala is one place to rent wedding wear: bridal lehenga, sherwani, ghagra and jewellery, and to find feta and makeup artists. Compare prices from verified shops and ask on WhatsApp.",
		tagline: "Why own what you wear once?",
		intro: "Wedding outfits, jewellery, feta and makeup artists, in one place.",
		home: "Home",
		stores: "Stores",
		account: "Account",
		menu: "Main menu",
		expand: "Expand",
		collapse: "Collapse",
		language: "Language",
		appearance: "Appearance",
		auto: "Auto",
		light: "Light",
		dark: "Dark",
		who: "Who is it for?",
		her: "Her",
		him: "Him",
		all: "All",
		clothes: "Clothes",
		jewellery: "Jewellery",
		feta: "Feta",
		makeup: "Makeup",
		storesAndArtists: "Stores and artists",
		seeAll: "See all stores",
		noStores: "No stores here yet.",
		storesFailed: "The stores did not load. Check your internet and try again.",
		tryAgain: "Try again",
		loading: "Loading",
		notFound: "This page does not exist.",
		somethingWrong: "This page did not load. Please try again.",
		goHome: "Go to home",
		search: "Search",
		searchHint: {
			her: "Lehenga, ghagra, jewellery",
			him: "Sherwani, achkan, feta",
		},
		back: "Back",
		verified: "Verified",
		perDay: "per day",
		worth: (price: string) => `Worth ${price}`,
		heroPrice: (price: string) => `Rent wedding outfits from ${price} a day`,
		proof: (outfits: number, shops: number) =>
			`${outfits} ${outfits === 1 ? "outfit" : "outfits"} from ${shops} ${shops === 1 ? "shop" : "shops"}`,
		approved: "Every shop is approved by an admin.",
		dressFor: "Dress for the occasion",
		recentlyAdded: "Recently added",
		noOutfits: "No outfits here yet.",
		noMatch: "Nothing matches. Try another word.",
		seeFor: { her: "See outfits for her", him: "See outfits for him" },
		category: "Category",
		forWhom: { her: "for her", him: "for him", both: "for her and him" },
		sizes: "Sizes",
		freeSize: "Free size",
		colour: "Colour",
		occasion: "Occasion",
		deposit: "Deposit and damage",
		depositText: (price: string) =>
			`${price} at pickup, returned after inspection. Damage is agreed with the shop before you take the outfit.`,
		shop: "Shop",
		packages: "Packages",
		from: (price: string) => `From ${price}`,
		years: (count: number) => `${count} years`,
		occasions: {
			wedding: {
				name: "Wedding",
				title: "Wedding outfits on rent: lehenga, sherwani",
				heading: "Wedding outfits on rent",
				description:
					"Lehenga and bridal jewellery for women, sherwani, achkan and feta for men, from shops near you.",
			},
			engagement: {
				name: "Engagement",
				title: "Engagement outfits on rent: lehenga, jodhpuri",
				heading: "Engagement outfits on rent",
				description:
					"Lehenga and gown for women, jodhpuri and Indo-western for men, from shops near you.",
			},
			mehendi: {
				name: "Mehendi",
				title: "Mehendi dress on rent: sharara, lehenga",
				heading: "Mehendi dress on rent",
				description:
					"Sharara and lehenga for women, kurta and jacket for men, from shops near you.",
			},
			haldi: {
				name: "Haldi",
				title: "Haldi dress on rent: lehenga, kurta",
				heading: "Haldi dress on rent",
				description:
					"Lehenga and sharara for women, kurta sets for men, from shops near you.",
			},
			sangeet: {
				name: "Sangeet",
				title: "Sangeet dress on rent: ghagra, Indo-western",
				heading: "Sangeet dress on rent",
				description:
					"Ghagra and lehenga for women, Indo-western and jodhpuri for men, from shops near you.",
			},
			reception: {
				name: "Reception",
				title: "Reception outfits on rent: gown, tuxedo",
				heading: "Reception outfits on rent",
				description:
					"Gown and lehenga for women, tuxedo and jodhpuri for men, from shops near you.",
			},
			navratri: {
				name: "Navratri",
				title: "Navratri dress on rent: chaniya choli, kediyu",
				heading: "Navratri dress on rent",
				description:
					"Ghagra choli and chaniya choli for women, kediyu and kurta for men, from shops near you.",
			},
		},
		legal: {
			privacyTitle: "Privacy policy",
			termsTitle: "Terms of use",
			updated: "Last updated 2 January 2027",
			contact: "Questions or requests:",
			more: "Read more",
			privacy: [
				{
					heading: "Who we are",
					text: [
						"House of Sohala is a directory of wedding wear rental shops, feta artists and makeup artists, and a daily register for those shops. This page explains what we collect and why.",
					],
				},
				{
					heading: "What we collect",
					text: [
						"When you sign in with Google: your name and email address.",
						"When you contact a shop or artist: your phone number, the dates, the items and the size you chose. That shop or artist can see them.",
						"When you list a shop or service: the business name, area, address, phone and WhatsApp numbers, photos and prices.",
						"What you add yourself: photos, likes, reviews and feedback, and the questions you type to Reet.",
					],
				},
				{
					heading: "How we use it",
					text: [
						"To show listings, send your enquiry to the shop or artist, run the booking register, and keep the site safe. We use your network address to limit repeated requests and to count page views.",
					],
				},
				{
					heading: "Who can see it",
					text: [
						"A shop or artist sees only what you send to them. Our admins check new shops and handle reports.",
						"We use Cloudflare and Supabase to run the site, and Google for sign-in and for Reet. Questions you type to Reet may be processed by Google.",
						"We do not sell your data.",
					],
				},
				{
					heading: "Cookies and notifications",
					text: [
						"We use cookies to keep you signed in and to remember your language, your chosen business and the register month. We do not use advertising cookies.",
						"Notifications on your phone or browser are sent only if you turn them on. You can turn them off in your browser settings.",
					],
				},
				{
					heading: "Keeping and deleting",
					text: [
						"We keep your data while your account is in use. You can sign out, remove your likes, and ask us to correct or delete your data.",
					],
				},
				{
					heading: "Changes",
					text: [
						"If this policy changes, we will update this page and the date above.",
					],
				},
			],
			terms: [
				{
					heading: "About the service",
					text: [
						"House of Sohala helps you find wedding wear and artists, and lets shops and artists keep a booking register. We are not the shop or the artist. Any rental or service is an agreement between you and them.",
					],
				},
				{
					heading: "Payments and prices",
					text: [
						"We do not take payment for rentals or services. Prices, deposits and availability are set by each shop or artist and can change. Check with them before you rely on them.",
					],
				},
				{
					heading: "Your account",
					text: [
						"You sign in with Google. Keep your account safe and give true details.",
					],
				},
				{
					heading: "Shops and artists",
					text: [
						"You must be allowed to list what you add, and the photos must be yours or used with permission. Keep prices and stock correct.",
						"A new or changed shop name, address, phone or WhatsApp number may be checked by an admin before your page shows again. We may hide or remove listings that are false, unsafe or break these terms.",
					],
				},
				{
					heading: "Plans and fees",
					text: [
						"A shop may pay a plan fee. The plan limits, fees and due dates are shown on the Plan page of your dashboard.",
					],
				},
				{
					heading: "Reviews, photos and feedback",
					text: [
						"What you post must be true and lawful. We may remove content that is abusive or misleading. You allow us to show the photos and reviews you post on the site.",
					],
				},
				{
					heading: "Ask Reet",
					text: [
						"Reet is an automated helper. It can make mistakes. Check details with the shop before you book.",
					],
				},
				{
					heading: "Our responsibility",
					text: [
						"We try to keep the site working, but we cannot promise it will always be available or free of errors. We are not responsible for a shop’s or artist’s items, service, dates, refunds or deposits.",
					],
				},
				{
					heading: "Changes and law",
					text: [
						"We may change these terms and will update this page when we do. These terms follow the laws of India.",
					],
				},
			],
		},
		pages: {
			clothes: {
				title: "Wedding clothes on rent: lehenga, sherwani",
				description:
					"Shops that rent wedding clothes for women and men: lehenga, ghagra, sherwani and achkan.",
			},
			jewellery: {
				title: "Wedding jewellery on rent",
				description:
					"Shops that rent bridal sets, kundan, polki and groom mala for your wedding.",
			},
			feta: {
				title: "Feta artists for weddings",
				description: "Artists who tie the feta for the groom and his family.",
			},
			makeup: {
				title: "Bridal makeup artists",
				description: "Makeup artists for the bride and her family.",
			},
			stores: {
				title: "Wedding wear stores and artists",
				description:
					"Clothes and jewellery rental shops, feta artists and makeup artists for your wedding.",
			},
		},
	},
	mr: {
		homeTitle: "लग्नाचे कपडे भाड्याने",
		homeDescription:
			"House of Sohala वर लग्नाचे कपडे भाड्याने मिळतात: नवरीचा लेहेंगा, शेरवानी, घागरा आणि दागिने. फेटा आणि मेकअप आर्टिस्टही एकाच ठिकाणी. सत्यापित दुकानांच्या किमती पहा आणि WhatsApp वर विचारा.",
		tagline: "एकदाच घालायचं, ते विकत का घ्यायचं?",
		intro: "दुकानांचे लग्नाचे कपडे, दागिने, फेटा आणि मेकअप आर्टिस्ट, एकाच ठिकाणी.",
		home: "मुख्यपृष्ठ",
		stores: "दुकानदार",
		account: "खाते",
		menu: "मुख्य मेनू",
		expand: "मोठे करा",
		collapse: "लहान करा",
		language: "भाषा",
		appearance: "रंगरूप",
		auto: "ऑटो",
		light: "लाइट",
		dark: "डार्क",
		who: "कोणासाठी हवे आहे?",
		her: "तिच्यासाठी",
		him: "त्याच्यासाठी",
		all: "सर्व",
		clothes: "कपडे",
		jewellery: "दागिने",
		feta: "फेटा",
		makeup: "मेकअप",
		storesAndArtists: "दुकानदार आणि कलाकार",
		seeAll: "सर्व दुकानदार पहा",
		noStores: "इथे अजून दुकानदार नाहीत.",
		storesFailed: "दुकानदार दिसू शकले नाहीत. इंटरनेट तपासा आणि पुन्हा प्रयत्न करा.",
		tryAgain: "पुन्हा प्रयत्न करा",
		loading: "लोड होत आहे",
		notFound: "हे पान अस्तित्वात नाही.",
		somethingWrong: "हे पान उघडले नाही. पुन्हा प्रयत्न करा.",
		goHome: "मुख्यपृष्ठावर जा",
		search: "शोधा",
		searchHint: {
			her: "लेहेंगा, घागरा, दागिने शोधा",
			him: "शेरवानी, अचकन, फेटा शोधा",
		},
		back: "मागे",
		verified: "सत्यापित",
		perDay: "प्रति दिवस",
		worth: (price: string) => `किंमत ${price}`,
		heroPrice: (price: string) => `लग्नाचे कपडे भाड्याने, दिवसाला ${price} पासून`,
		proof: (outfits: number, shops: number) =>
			`${shops} ${shops === 1 ? "दुकानातले" : "दुकानांतले"} ${outfits} पोशाख`,
		approved: "प्रत्येक दुकान अ‍ॅडमिनने मंजूर केलेले आहे.",
		dressFor: "प्रसंगानुसार निवडा",
		recentlyAdded: "नुकतेच जोडलेले",
		noOutfits: "इथे अजून पोशाख नाहीत.",
		noMatch: "काही सापडले नाही. दुसरा शब्द वापरून पहा.",
		seeFor: { her: "तिच्यासाठी पोशाख पहा", him: "त्याच्यासाठी पोशाख पहा" },
		category: "प्रकार",
		forWhom: { her: "तिच्यासाठी", him: "त्याच्यासाठी", both: "दोघांसाठी" },
		sizes: "साइझ",
		freeSize: "फ्री साइझ",
		colour: "रंग",
		occasion: "प्रसंग",
		deposit: "अनामत आणि नुकसान",
		depositText: (price: string) =>
			`घेताना ${price}, तपासणीनंतर परत. नुकसानाबद्दल पोशाख घेण्याआधी दुकानाशी ठरवा.`,
		shop: "दुकान",
		packages: "पॅकेज",
		from: (price: string) => `${price} पासून`,
		years: (count: number) => `${count} वर्षे`,
		occasions: {
			wedding: {
				name: "लग्न",
				title: "लग्नासाठी कपडे भाड्याने: लेहेंगा, शेरवानी",
				heading: "लग्नासाठी कपडे भाड्याने",
				description:
					"महिलांसाठी लेहेंगा आणि दागिने, पुरुषांसाठी शेरवानी, अचकन आणि फेटा. तुमच्या जवळच्या दुकानांतून.",
			},
			engagement: {
				name: "साखरपुडा",
				title: "साखरपुड्यासाठी कपडे भाड्याने: लेहेंगा, जोधपुरी",
				heading: "साखरपुड्यासाठी कपडे भाड्याने",
				description:
					"महिलांसाठी लेहेंगा आणि गाऊन, पुरुषांसाठी जोधपुरी आणि इंडो-वेस्टर्न. तुमच्या जवळच्या दुकानांतून.",
			},
			mehendi: {
				name: "मेहंदी",
				title: "मेहंदीसाठी कपडे भाड्याने: शरारा, लेहेंगा",
				heading: "मेहंदीसाठी कपडे भाड्याने",
				description:
					"महिलांसाठी शरारा आणि लेहेंगा, पुरुषांसाठी कुर्ता आणि जॅकेट. तुमच्या जवळच्या दुकानांतून.",
			},
			haldi: {
				name: "हळद",
				title: "हळदीसाठी कपडे भाड्याने: लेहेंगा, कुर्ता",
				heading: "हळदीसाठी कपडे भाड्याने",
				description:
					"महिलांसाठी लेहेंगा आणि शरारा, पुरुषांसाठी कुर्ता सेट. तुमच्या जवळच्या दुकानांतून.",
			},
			sangeet: {
				name: "संगीत",
				title: "संगीतासाठी कपडे भाड्याने: घागरा, इंडो-वेस्टर्न",
				heading: "संगीतासाठी कपडे भाड्याने",
				description:
					"महिलांसाठी घागरा आणि लेहेंगा, पुरुषांसाठी इंडो-वेस्टर्न आणि जोधपुरी. तुमच्या जवळच्या दुकानांतून.",
			},
			reception: {
				name: "रिसेप्शन",
				title: "रिसेप्शनसाठी कपडे भाड्याने: गाऊन, टक्सिडो",
				heading: "रिसेप्शनसाठी कपडे भाड्याने",
				description:
					"महिलांसाठी गाऊन आणि लेहेंगा, पुरुषांसाठी टक्सिडो आणि जोधपुरी. तुमच्या जवळच्या दुकानांतून.",
			},
			navratri: {
				name: "नवरात्री",
				title: "नवरात्रीसाठी कपडे भाड्याने: घागरा चोली, केडियू",
				heading: "नवरात्रीसाठी कपडे भाड्याने",
				description:
					"महिलांसाठी घागरा चोली आणि चनिया चोली, पुरुषांसाठी केडियू आणि कुर्ता. तुमच्या जवळच्या दुकानांतून.",
			},
		},
		legal: {
			privacyTitle: "गोपनीयता धोरण",
			termsTitle: "वापराच्या अटी",
			updated: "शेवटचे अद्यतन 2 जानेवारी 2027",
			contact: "प्रश्न किंवा विनंत्यांसाठी:",
			more: "अधिक वाचा",
			privacy: [
				{
					heading: "आम्ही कोण आहोत",
					text: [
						"हाऊस ऑफ सोहाला ही लग्नाचे कपडे भाड्याने देणारी दुकाने, फेटा कलाकार आणि मेकअप आर्टिस्ट यांची यादी आहे, तसेच या दुकानांसाठी रोजची नोंदवही आहे. आम्ही काय गोळा करतो आणि का, ते या पानावर सांगितले आहे.",
					],
				},
				{
					heading: "आम्ही काय गोळा करतो",
					text: [
						"Google ने साइन इन केल्यावर: तुमचे नाव आणि ईमेल पत्ता.",
						"दुकान किंवा कलाकाराशी संपर्क साधल्यावर: तुमचा फोन नंबर, तारखा, वस्तू आणि तुम्ही निवडलेला साइज. ते दुकान किंवा कलाकार हे पाहू शकतात.",
						"दुकान किंवा सेवा नोंदवल्यावर: व्यवसायाचे नाव, परिसर, पत्ता, फोन आणि WhatsApp नंबर, फोटो आणि किमती.",
						"तुम्ही स्वतः जोडलेले: फोटो, आवडी, रिव्ह्यू आणि अभिप्राय, आणि तुम्ही रीतला लिहिलेले प्रश्न.",
					],
				},
				{
					heading: "आम्ही त्याचा वापर कसा करतो",
					text: [
						"याद्या दाखवण्यासाठी, तुमची चौकशी दुकान किंवा कलाकाराला पाठवण्यासाठी, बुकिंग नोंदवही चालवण्यासाठी आणि साइट सुरक्षित ठेवण्यासाठी. वारंवार येणाऱ्या विनंत्या मर्यादित करण्यासाठी आणि पाहिलेली पाने मोजण्यासाठी आम्ही तुमचा नेटवर्क पत्ता वापरतो.",
					],
				},
				{
					heading: "कोण पाहू शकते",
					text: [
						"दुकान किंवा कलाकार फक्त तुम्ही त्यांना पाठवलेली माहिती पाहतात. आमचे अॅडमिन नवीन दुकाने तपासतात आणि तक्रारी हाताळतात.",
						"साइट चालवण्यासाठी आम्ही Cloudflare आणि Supabase वापरतो, तर साइन इन आणि रीतसाठी Google वापरतो. तुम्ही रीतला लिहिलेले प्रश्न Google कडून प्रक्रिया केले जाऊ शकतात.",
						"आम्ही तुमची माहिती विकत नाही.",
					],
				},
				{
					heading: "कुकीज आणि सूचना",
					text: [
						"तुम्हाला साइन इन ठेवण्यासाठी आणि तुमची भाषा, निवडलेला व्यवसाय आणि नोंदवहीचा महिना लक्षात ठेवण्यासाठी आम्ही कुकीज वापरतो. जाहिरातींसाठीच्या कुकीज आम्ही वापरत नाही.",
						"फोन किंवा ब्राउझरवरील सूचना तुम्ही चालू केल्या तरच पाठवल्या जातात. त्या ब्राउझरच्या सेटिंगमध्ये बंद करता येतात.",
					],
				},
				{
					heading: "माहिती ठेवणे आणि हटवणे",
					text: [
						"तुमचे खाते वापरात असेपर्यंत आम्ही तुमची माहिती ठेवतो. तुम्ही साइन आउट करू शकता, तुमच्या आवडी काढू शकता आणि तुमची माहिती दुरुस्त किंवा हटवण्यास सांगू शकता.",
					],
				},
				{
					heading: "बदल",
					text: ["हे धोरण बदलल्यास आम्ही हे पान आणि वरील तारीख अद्ययावत करू."],
				},
			],
			terms: [
				{
					heading: "सेवेबद्दल",
					text: [
						"हाऊस ऑफ सोहाला तुम्हाला लग्नाचे कपडे आणि कलाकार शोधण्यास मदत करते आणि दुकाने व कलाकारांना बुकिंग नोंदवही ठेवू देते. आम्ही दुकान किंवा कलाकार नाही. भाडे किंवा सेवा हा तुमच्या आणि त्यांच्यातील करार आहे.",
					],
				},
				{
					heading: "पैसे आणि किमती",
					text: [
						"आम्ही भाड्याचे किंवा सेवेचे पैसे घेत नाही. किमती, अनामत रक्कम आणि उपलब्धता प्रत्येक दुकान किंवा कलाकार ठरवतो आणि त्या बदलू शकतात. त्यावर अवलंबून राहण्यापूर्वी त्यांच्याकडे खात्री करा.",
					],
				},
				{
					heading: "तुमचे खाते",
					text: [
						"तुम्ही Google ने साइन इन करता. तुमचे खाते सुरक्षित ठेवा आणि खरी माहिती द्या.",
					],
				},
				{
					heading: "दुकाने आणि कलाकार",
					text: [
						"तुम्ही जे जोडता ते नोंदवण्याची तुम्हाला परवानगी असली पाहिजे आणि फोटो तुमचे किंवा परवानगीने वापरलेले असले पाहिजेत. किमती आणि साठा बरोबर ठेवा.",
						"नवीन किंवा बदललेले दुकानाचे नाव, पत्ता, फोन किंवा WhatsApp नंबर यांमुळे तुमचे पान पुन्हा दिसण्यापूर्वी अॅडमिन ते तपासू शकतो. खोट्या, असुरक्षित किंवा या अटी मोडणाऱ्या याद्या आम्ही लपवू किंवा काढू शकतो.",
					],
				},
				{
					heading: "प्लॅन आणि शुल्क",
					text: [
						"दुकान प्लॅन शुल्क भरू शकते. प्लॅनच्या मर्यादा, शुल्क आणि देय तारखा तुमच्या डॅशबोर्डवरील प्लॅन पानावर दिसतात.",
					],
				},
				{
					heading: "रिव्ह्यू, फोटो आणि अभिप्राय",
					text: [
						"तुम्ही लिहिलेले खरे आणि कायदेशीर असले पाहिजे. शिवीगाळ करणारा किंवा दिशाभूल करणारा मजकूर आम्ही काढू शकतो. तुम्ही टाकलेले फोटो आणि रिव्ह्यू साइटवर दाखवण्याची तुम्ही आम्हाला परवानगी देता.",
					],
				},
				{
					heading: "रीतला विचारा",
					text: [
						"रीत ही स्वयंचलित मदतनीस आहे. तिच्याकडून चुका होऊ शकतात. बुकिंग करण्यापूर्वी दुकानाकडे तपशील तपासा.",
					],
				},
				{
					heading: "आमची जबाबदारी",
					text: [
						"साइट चालू ठेवण्याचा आम्ही प्रयत्न करतो, पण ती नेहमी उपलब्ध किंवा चुकांशिवाय असेल याची हमी देऊ शकत नाही. दुकान किंवा कलाकाराच्या वस्तू, सेवा, तारखा, परतावे किंवा अनामत रकमेला आम्ही जबाबदार नाही.",
					],
				},
				{
					heading: "बदल आणि कायदा",
					text: [
						"आम्ही या अटी बदलू शकतो आणि तसे केल्यास हे पान अद्ययावत करू. या अटी भारताच्या कायद्यांनुसार आहेत.",
					],
				},
			],
		},
		pages: {
			clothes: {
				title: "लग्नाचे कपडे भाड्याने: लेहेंगा, शेरवानी",
				description:
					"महिला आणि पुरुषांचे लग्नाचे कपडे भाड्याने देणारी दुकाने: लेहेंगा, घागरा, शेरवानी आणि अचकन.",
			},
			jewellery: {
				title: "लग्नाचे दागिने भाड्याने",
				description: "नवरीचे सेट, कुंदन, पोल्की आणि नवरदेवाची माळ भाड्याने देणारी दुकाने.",
			},
			feta: {
				title: "लग्नासाठी फेटा कलाकार",
				description: "नवरदेव आणि घरच्यांना फेटा बांधणारे कलाकार.",
			},
			makeup: {
				title: "ब्रायडल मेकअप आर्टिस्ट",
				description: "नवरी आणि घरच्यांसाठी मेकअप आर्टिस्ट.",
			},
			stores: {
				title: "लग्नाच्या कपड्यांची दुकाने आणि कलाकार",
				description:
					"लग्नासाठी कपडे आणि दागिने भाड्याने देणारी दुकाने, फेटा कलाकार आणि मेकअप आर्टिस्ट.",
			},
		},
	},
	hi: {
		homeTitle: "शादी के कपड़े किराए पर",
		homeDescription:
			"House of Sohala पर शादी के कपड़े किराए पर मिलते हैं: दुल्हन का लहंगा, शेरवानी, घाघरा और गहने। साफा और मेकअप आर्टिस्ट भी एक ही जगह। सत्यापित दुकानों की कीमत देखें और WhatsApp पर पूछें।",
		tagline: "जो एक बार पहनना है, उसे खरीदें क्यों?",
		intro: "दुकानों से शादी के कपड़े, गहने, साफा और मेकअप आर्टिस्ट, एक ही जगह.",
		home: "होम",
		stores: "दुकानदार",
		account: "खाता",
		menu: "मुख्य मेनू",
		expand: "बड़ा करें",
		collapse: "छोटा करें",
		language: "भाषा",
		appearance: "रंगरूप",
		auto: "ऑटो",
		light: "लाइट",
		dark: "डार्क",
		who: "किसके लिए चाहिए?",
		her: "लेडीज़",
		him: "जेंट्स",
		all: "सब",
		clothes: "कपड़े",
		jewellery: "गहने",
		feta: "साफा",
		makeup: "मेकअप",
		storesAndArtists: "दुकानदार और कलाकार",
		seeAll: "सभी दुकानदार देखें",
		noStores: "यहाँ अभी कोई दुकानदार नहीं है।",
		storesFailed: "दुकानदार नहीं दिख पाए। इंटरनेट देखें और फिर कोशिश करें।",
		tryAgain: "फिर कोशिश करें",
		loading: "लोड हो रहा है",
		notFound: "यह पेज मौजूद नहीं है।",
		somethingWrong: "यह पेज नहीं खुला। फिर कोशिश करें।",
		goHome: "होम पर जाएं",
		search: "खोजें",
		searchHint: { her: "लहंगा, घाघरा, गहने खोजें", him: "शेरवानी, अचकन, साफा खोजें" },
		back: "वापस",
		verified: "सत्यापित",
		perDay: "प्रति दिन",
		worth: (price: string) => `कीमत ${price}`,
		heroPrice: (price: string) => `शादी के कपड़े किराए पर, ${price} प्रतिदिन से`,
		proof: (outfits: number, shops: number) =>
			`${shops} ${shops === 1 ? "दुकान" : "दुकानों"} के ${outfits} कपड़े`,
		approved: "हर दुकान एडमिन से मंज़ूर है।",
		dressFor: "मौके के हिसाब से चुनें",
		recentlyAdded: "हाल में जोड़े गए",
		noOutfits: "यहाँ अभी कोई पोशाक नहीं है।",
		noMatch: "कुछ नहीं मिला। दूसरा शब्द आज़माएं।",
		seeFor: { her: "लेडीज़ पोशाक देखें", him: "जेंट्स पोशाक देखें" },
		category: "श्रेणी",
		forWhom: { her: "लेडीज़", him: "जेंट्स", both: "दोनों के लिए" },
		sizes: "साइज़",
		freeSize: "फ़्री साइज़",
		colour: "रंग",
		occasion: "मौका",
		deposit: "जमा राशि और नुकसान",
		depositText: (price: string) =>
			`लेते समय ${price}, जाँच के बाद वापस। नुकसान की बात पोशाक लेने से पहले दुकान से तय करें।`,
		shop: "दुकान",
		packages: "पैकेज",
		from: (price: string) => `${price} से शुरू`,
		years: (count: number) => `${count} साल`,
		occasions: {
			wedding: {
				name: "शादी",
				title: "शादी के कपड़े किराए पर: लहंगा, शेरवानी",
				heading: "शादी के लिए कपड़े किराए पर",
				description:
					"महिलाओं के लिए लहंगा और गहने, पुरुषों के लिए शेरवानी, अचकन और साफा। आपके पास की दुकानों से।",
			},
			engagement: {
				name: "सगाई",
				title: "सगाई के कपड़े किराए पर: लहंगा, जोधपुरी",
				heading: "सगाई के लिए कपड़े किराए पर",
				description:
					"महिलाओं के लिए लहंगा और गाउन, पुरुषों के लिए जोधपुरी और इंडो-वेस्टर्न। आपके पास की दुकानों से।",
			},
			mehendi: {
				name: "मेहंदी",
				title: "मेहंदी के कपड़े किराए पर: शरारा, लहंगा",
				heading: "मेहंदी के लिए कपड़े किराए पर",
				description:
					"महिलाओं के लिए शरारा और लहंगा, पुरुषों के लिए कुर्ता और जैकेट। आपके पास की दुकानों से।",
			},
			haldi: {
				name: "हल्दी",
				title: "हल्दी के कपड़े किराए पर: लहंगा, कुर्ता",
				heading: "हल्दी के लिए कपड़े किराए पर",
				description:
					"महिलाओं के लिए लहंगा और शरारा, पुरुषों के लिए कुर्ता सेट। आपके पास की दुकानों से।",
			},
			sangeet: {
				name: "संगीत",
				title: "संगीत के कपड़े किराए पर: घाघरा, इंडो-वेस्टर्न",
				heading: "संगीत के लिए कपड़े किराए पर",
				description:
					"महिलाओं के लिए घाघरा और लहंगा, पुरुषों के लिए इंडो-वेस्टर्न और जोधपुरी। आपके पास की दुकानों से।",
			},
			reception: {
				name: "रिसेप्शन",
				title: "रिसेप्शन के कपड़े किराए पर: गाउन, टक्सीडो",
				heading: "रिसेप्शन के लिए कपड़े किराए पर",
				description:
					"महिलाओं के लिए गाउन और लहंगा, पुरुषों के लिए टक्सीडो और जोधपुरी। आपके पास की दुकानों से।",
			},
			navratri: {
				name: "नवरात्रि",
				title: "नवरात्रि के कपड़े किराए पर: चनिया चोली, केडियू",
				heading: "नवरात्रि के लिए कपड़े किराए पर",
				description:
					"महिलाओं के लिए घाघरा चोली और चनिया चोली, पुरुषों के लिए केडियू और कुर्ता। आपके पास की दुकानों से।",
			},
		},
		legal: {
			privacyTitle: "गोपनीयता नीति",
			termsTitle: "उपयोग की शर्तें",
			updated: "आख़िरी अपडेट 2 जनवरी 2027",
			contact: "सवाल या अनुरोध के लिए:",
			more: "और पढ़ें",
			privacy: [
				{
					heading: "हम कौन हैं",
					text: [
						"हाउस ऑफ़ सोहाला शादी के कपड़े किराए पर देने वाली दुकानों, साफा कलाकारों और मेकअप आर्टिस्ट की सूची है, और इन दुकानों के लिए रोज़ का रजिस्टर भी है। हम क्या जमा करते हैं और क्यों, यह इस पेज पर बताया गया है।",
					],
				},
				{
					heading: "हम क्या जमा करते हैं",
					text: [
						"Google से साइन इन करने पर: आपका नाम और ईमेल पता।",
						"किसी दुकान या कलाकार से संपर्क करने पर: आपका फ़ोन नंबर, तारीख़ें, चीज़ें और आपका चुना हुआ साइज़। वह दुकान या कलाकार इन्हें देख सकता है।",
						"दुकान या सेवा जोड़ने पर: कारोबार का नाम, इलाका, पता, फ़ोन और WhatsApp नंबर, फ़ोटो और कीमतें।",
						"जो आप खुद जोड़ते हैं: फ़ोटो, पसंद, रिव्यू और फ़ीडबैक, और रीत से पूछे गए सवाल।",
					],
				},
				{
					heading: "हम इसका उपयोग कैसे करते हैं",
					text: [
						"सूचियाँ दिखाने, आपकी पूछताछ दुकान या कलाकार तक पहुँचाने, बुकिंग रजिस्टर चलाने और साइट को सुरक्षित रखने के लिए। बार-बार आने वाले अनुरोध सीमित करने और देखे गए पेज गिनने के लिए हम आपका नेटवर्क पता इस्तेमाल करते हैं।",
					],
				},
				{
					heading: "कौन देख सकता है",
					text: [
						"दुकान या कलाकार सिर्फ़ वही देखता है जो आप उसे भेजते हैं। हमारे एडमिन नई दुकानें जाँचते हैं और शिकायतें देखते हैं।",
						"साइट चलाने के लिए हम Cloudflare और Supabase इस्तेमाल करते हैं, और साइन इन तथा रीत के लिए Google। रीत से पूछे गए सवाल Google द्वारा प्रोसेस किए जा सकते हैं।",
						"हम आपका डेटा बेचते नहीं हैं।",
					],
				},
				{
					heading: "कुकीज़ और सूचनाएँ",
					text: [
						"आपको साइन इन रखने और आपकी भाषा, चुना हुआ कारोबार और रजिस्टर का महीना याद रखने के लिए हम कुकीज़ इस्तेमाल करते हैं। विज्ञापन वाली कुकीज़ हम इस्तेमाल नहीं करते।",
						"फ़ोन या ब्राउज़र की सूचनाएँ तभी भेजी जाती हैं जब आप उन्हें चालू करें। आप उन्हें ब्राउज़र की सेटिंग में बंद कर सकते हैं।",
					],
				},
				{
					heading: "डेटा रखना और हटाना",
					text: [
						"जब तक आपका खाता उपयोग में है, हम आपका डेटा रखते हैं। आप साइन आउट कर सकते हैं, अपनी पसंद हटा सकते हैं, और अपना डेटा सुधारने या हटाने को कह सकते हैं।",
					],
				},
				{
					heading: "बदलाव",
					text: ["अगर यह नीति बदलती है, तो हम यह पेज और ऊपर की तारीख़ अपडेट करेंगे।"],
				},
			],
			terms: [
				{
					heading: "सेवा के बारे में",
					text: [
						"हाउस ऑफ़ सोहाला आपको शादी के कपड़े और कलाकार ढूंढने में मदद करता है, और दुकानों व कलाकारों को बुकिंग रजिस्टर रखने देता है। हम दुकान या कलाकार नहीं हैं। किराया या सेवा आपके और उनके बीच का समझौता है।",
					],
				},
				{
					heading: "भुगतान और कीमतें",
					text: [
						"हम किराए या सेवा का पैसा नहीं लेते। कीमतें, जमा राशि और उपलब्धता हर दुकान या कलाकार तय करता है और ये बदल सकती हैं। इन पर भरोसा करने से पहले उनसे पूछ लें।",
					],
				},
				{
					heading: "आपका खाता",
					text: [
						"आप Google से साइन इन करते हैं। अपना खाता सुरक्षित रखें और सही जानकारी दें।",
					],
				},
				{
					heading: "दुकानें और कलाकार",
					text: [
						"आप जो जोड़ते हैं उसे सूची में डालने का आपको अधिकार होना चाहिए, और फ़ोटो आपके अपने या अनुमति से इस्तेमाल किए हुए हों। कीमतें और स्टॉक सही रखें।",
						"दुकान का नया या बदला हुआ नाम, पता, फ़ोन या WhatsApp नंबर आपके पेज के दोबारा दिखने से पहले एडमिन द्वारा जाँचा जा सकता है। झूठी, असुरक्षित या इन शर्तों को तोड़ने वाली सूचियाँ हम छिपा या हटा सकते हैं।",
					],
				},
				{
					heading: "प्लान और शुल्क",
					text: [
						"दुकान प्लान शुल्क दे सकती है। प्लान की सीमाएँ, शुल्क और देय तारीख़ें आपके डैशबोर्ड के प्लान पेज पर दिखती हैं।",
					],
				},
				{
					heading: "रिव्यू, फ़ोटो और फ़ीडबैक",
					text: [
						"आप जो लिखें वह सच और कानूनी होना चाहिए। गाली-गलौज या भ्रामक सामग्री हम हटा सकते हैं। आप जो फ़ोटो और रिव्यू डालते हैं, उन्हें साइट पर दिखाने की अनुमति आप हमें देते हैं।",
					],
				},
				{
					heading: "रीत से पूछें",
					text: [
						"रीत एक स्वचालित सहायक है। उससे गलतियाँ हो सकती हैं। बुकिंग से पहले दुकान से ब्योरा जाँच लें।",
					],
				},
				{
					heading: "हमारी ज़िम्मेदारी",
					text: [
						"हम साइट चालू रखने की कोशिश करते हैं, पर यह वादा नहीं कर सकते कि यह हमेशा उपलब्ध या गलतियों से मुक्त रहेगी। दुकान या कलाकार की चीज़ों, सेवा, तारीख़ों, रिफ़ंड या जमा राशि के लिए हम ज़िम्मेदार नहीं हैं।",
					],
				},
				{
					heading: "बदलाव और कानून",
					text: [
						"हम ये शर्तें बदल सकते हैं और ऐसा होने पर यह पेज अपडेट करेंगे। ये शर्तें भारत के कानूनों के अनुसार हैं।",
					],
				},
			],
		},
		pages: {
			clothes: {
				title: "शादी के कपड़े किराए पर: लहंगा, शेरवानी",
				description:
					"महिलाओं और पुरुषों के शादी के कपड़े किराए पर देने वाली दुकानें: लहंगा, घाघरा, शेरवानी और अचकन।",
			},
			jewellery: {
				title: "शादी के गहने किराए पर",
				description:
					"दुल्हन के सेट, कुंदन, पोल्की और दूल्हे की माला किराए पर देने वाली दुकानें।",
			},
			feta: {
				title: "शादी के लिए साफा कलाकार",
				description: "दूल्हे और परिवार को साफा बांधने वाले कलाकार।",
			},
			makeup: {
				title: "ब्राइडल मेकअप आर्टिस्ट",
				description: "दुल्हन और परिवार के लिए मेकअप आर्टिस्ट।",
			},
			stores: {
				title: "शादी के कपड़ों की दुकानें और कलाकार",
				description:
					"शादी के लिए कपड़े और गहने किराए पर देने वाली दुकानें, साफा कलाकार और मेकअप आर्टिस्ट।",
			},
		},
	},
};

export function getLang(param: string | undefined): Lang | null {
	if (param === undefined) return "en";
	if (param === "mr" || param === "hi") return param;
	return null;
}

export function langOf(pathname: string) {
	return getLang(pathname.split("/")[1]) ?? "en";
}

export function t(lang: Lang) {
	return messages[lang];
}

export function say(
	lang: Lang,
	text: string,
	values: Record<string, string | number> = {},
) {
	const translated = lang === "en" ? text : (phrases[text]?.[lang] ?? text);
	return translated.replace(/\{(\w+)\}/g, (whole, name) =>
		String(values[name] ?? whole),
	);
}

export function rupees(amount: number) {
	return `₹${amount.toLocaleString("en-IN")}`;
}

export function localePath(lang: Lang, to: string) {
	if (lang === "en") return to;
	return to === "/" ? `/${lang}` : `/${lang}${to}`;
}

export function plainPath(pathname: string) {
	return pathname.replace(/^\/(mr|hi)(?=\/|$)/, "") || "/";
}
