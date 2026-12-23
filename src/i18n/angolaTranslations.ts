import { DayItinerary, Language, ProvinceEntity, ProvinceItem, VerifiedEntity } from '../types';

export interface ProvinceLocalizedFields {
  region: string;
  tagline: string;
  descriptionKey: string;
  highlights: string[];
  suggestedItinerary: DayItinerary;
}

const REGION_MAP: Record<ProvinceItem['region'], { pt: string; en: string; fr: string }> = {
  Norte: { pt: 'Norte', en: 'North', fr: 'Nord' },
  Centro: { pt: 'Centro', en: 'Center', fr: 'Centre' },
  Sul: { pt: 'Sul', en: 'South', fr: 'Sud' },
  Leste: { pt: 'Leste', en: 'East', fr: 'Est' },
};

export function getLocalizedRegion(region: ProvinceItem['region'] | string, lang: Language): string {
  const entry = REGION_MAP[region as ProvinceItem['region']];
  return entry ? entry[lang] : region;
}

const PROVINCE_TRANSLATIONS: Record<string, { en: ProvinceLocalizedFields; fr: ProvinceLocalizedFields }> = {
  namibe: {
    en: {
      region: 'South',
      tagline: 'Where the ancient Namib desert meets the Atlantic Ocean.',
      descriptionKey:
        'Serra da Leba scenic pass and curves, Namib Desert, living fossil Welwitschia Mirabilis, Iona National Park, Tchitundo-Hulu rock paintings, and Arco sandstone canyons.',
      highlights: [
        'Serra da Leba (Viewpoint & Iconic Curves)',
        'Namib Desert & Welwitschia Mirabilis',
        'Arco do Carvalhão & Barreiras Beach',
        'Iona National Park',
        'Tchitundo-Hulu Rock Paintings',
        'Curoca River Mouth & Desert Oasis',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Dawn Desert & Welwitschia Exploration',
          description:
            'Depart by 4x4 at sunrise to observe century-old Welwitschia Mirabilis specimens in the Namib Desert and the Arco sandstone formations.',
          activityType: '4x4 Expedition / Nature',
        },
        afternoon: {
          title: 'Seaside Lunch & Swim at Moçâmedes Beaches',
          description:
            'Savor fresh seafood and grilled fish along Moçâmedes Bay, followed by a relaxing walk on calm coastal beaches.',
          activityType: 'Gastronomy & Coastal Leisure',
        },
        evening: {
          title: 'Viewpoint Sunset & Southern Culture',
          description:
            'Watch the sunset over golden dunes meeting the ocean and enjoy dinner with traditional flavors of southern Angola.',
          activityType: 'Scenic Views & Sunset',
        },
      },
    },
    fr: {
      region: 'Sud',
      tagline: 'Là où le désert millénaire du Namib embrasse l’océan Atlantique.',
      descriptionKey:
        'Col et lacets mythiques de Serra da Leba, Désert du Namibe, plante fossile Welwitschia Mirabilis, Parc National d’Iona, peintures rupestres de Tchitundo-Hulu et formations d’Arco.',
      highlights: [
        'Serra da Leba (Belvédère & Lacets Mythiques)',
        'Désert du Namib & Welwitschia Mirabilis',
        'Arco do Carvalhão & Plage das Barreiras',
        'Parc National d’Iona',
        'Peintures Rupestres de Tchitundo-Hulu',
        'Embouchure du Fleuve Curoca & Oasis',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Exploration Matinale du Désert & Welwitschia',
          description:
            'Départ en 4x4 à l’aube pour observer les spécimens centenaires de Welwitschia Mirabilis dans le désert du Namib et les formations d’Arco.',
          activityType: 'Expédition 4x4 / Nature',
        },
        afternoon: {
          title: 'Déjeuner en Bord de Mer & Baignade à Moçâmedes',
          description:
            'Dégustation de fruits de mer frais et poisson grillé dans la baie de Moçâmedes, suivie d’un moment de détente sur les plages calmes.',
          activityType: 'Gastronomie & Détente Côtière',
        },
        evening: {
          title: 'Coucher de Soleil au Belvédère & Culture Locale',
          description:
            'Contemplation du coucher de soleil sur les dunes dorées face à l’océan et dîner aux saveurs du sud de l’Angola.',
          activityType: 'Contemplation & Coucher de Soleil',
        },
      },
    },
  },
  luanda: {
    en: {
      region: 'North',
      tagline: 'The cosmopolitan pulse of the capital and the golden retreat of Mussulo Island.',
      descriptionKey:
        'Historic capital of Angola, Bay of Luanda, 16th-century Fortress of São Miguel, Miradouro da Lua, Barra do Kwanza, and the warm sandy beaches of Mussulo.',
      highlights: [
        'Mussulo Island & Flamingos Sandbar',
        'Luanda Bay Waterfront (Marginal)',
        'Fortress of São Miguel (Museum)',
        'Miradouro da Lua (Moon Viewpoint)',
        'Iron Palace & Ilha do Cabo',
        'Dr. António Agostinho Neto Memorial',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Boat Crossing to Mussulo Island',
          description:
            'Morning boat departure from Samba or Kapossoka pier for a day along Mussulo’s clear tropical waters.',
          activityType: 'Beach & Boating',
        },
        afternoon: {
          title: 'Traditional Mufete Lunch on the Island',
          description:
            'Authentic Mufete feast with grilled roosterfish, palm oil beans, toasted cassava meal, and fried plantains.',
          activityType: 'Typical Gastronomy',
        },
        evening: {
          title: 'Marginal Walk & Historic Fortress',
          description:
            'Return to the mainland to admire Luanda Bay city lights and panoramic views from the Fortress of São Miguel.',
          activityType: 'History & Culture',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'L’énergie cosmopolite de la capitale et le refuge doré de l’île de Mussulo.',
      descriptionKey:
        'Capitale historique de l’Angola, Baie de Luanda, Forteresse de São Miguel (XVIe siècle), Miradouro da Lua, Barra do Kwanza et plages de sable chaud à Mussulo.',
      highlights: [
        'Île de Mussulo & Banc des Flamants',
        'Promenade de la Baie de Luanda (Marginal)',
        'Forteresse de São Miguel (Musée)',
        'Miradouro da Lua',
        'Palais de Fer & Ilha do Cabo',
        'Mémorial Dr António Agostinho Neto',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Traversée en Bateau vers Mussulo',
          description:
            'Embarquement matinal au quai de Samba ou Kapossoka pour une journée sur les plages tropicales aux eaux limpides.',
          activityType: 'Plage & Nautisme',
        },
        afternoon: {
          title: 'Mufete Traditionnel sur l’Île',
          description:
            'Déjeuner authentique avec mufete de poisson grillé, haricots à l’huile de palme, farine de manioc et bananes plantains.',
          activityType: 'Gastronomie Typique',
        },
        evening: {
          title: 'Balade sur la Marginal & Forteresse Historique',
          description:
            'Retour sur le continent pour admirer les lumières de la baie de Luanda et la vue panoramique depuis la forteresse.',
          activityType: 'Histoire & Culture',
        },
      },
    },
  },
  malanje: {
    en: {
      region: 'North',
      tagline: 'Majestic waterfalls and the sacred sanctuary of the Giant Sable Antelope.',
      descriptionKey:
        'Magnificent Kalandula Falls on the Lucala River, the enigmatic Black Rocks of Pungo Andongo, Cangandala National Park, and the Kwanza Rapids.',
      highlights: [
        'Kalandula Falls (105m drop)',
        'Black Rocks of Pungo Andongo',
        'Cangandala National Park',
        'Kwanza Rapids & Capanda Dam',
        'Musseleje Waterfalls',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Kalandula Falls Viewpoints',
          description:
            'Guided visit to the upper scenic overlook and eco-trail descent to the base of the cascading waterfall curtain.',
          activityType: 'Ecotourism & Photography',
        },
        afternoon: {
          title: 'Journey to Pungo Andongo',
          description:
            'Drive to the colossal black granite monoliths and visit the historic footprints of Queen Njinga.',
          activityType: 'History & Geological Landscape',
        },
        evening: {
          title: 'Dinner with Kizaca & Lucala River Fish',
          description:
            'Warm evening meal featuring regional specialties and rest at a local eco-lodge.',
          activityType: 'Traditional Cuisine',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'Des chutes d’eau majestueuses et le sanctuaire sacré de l’Hippotrague noir géant.',
      descriptionKey:
        'Majestueuses chutes de Kalandula sur le fleuve Lucala, énigmatiques Pierres Noires de Pungo Andongo, Parc National de Cangandala et Rapides du Kwanza.',
      highlights: [
        'Chutes de Kalandula (105 m de haut)',
        'Pierres Noires de Pungo Andongo',
        'Parc National de Cangandala',
        'Rapides du Kwanza & Capanda',
        'Chutes de Musseleje',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Belvédères des Chutes de Kalandula',
          description:
            'Visite guidée du belvédère supérieur et descente par le sentier écologique jusqu’au pied des cascades.',
          activityType: 'Écotourisme & Photographie',
        },
        afternoon: {
          title: 'Cap sur Pungo Andongo',
          description:
            'Parcours jusqu’aux colossaux monolithes de granit noir et découverte des empreintes historiques de la Reine Ginga.',
          activityType: 'Histoire & Géologie',
        },
        evening: {
          title: 'Dîner de Kizaca et Poisson du Lucala',
          description:
            'Repas chaleureux aux saveurs locales et nuit reposante dans un éco-lodge de la région.',
          activityType: 'Cuisine Traditionnelle',
        },
      },
    },
  },
  huila: {
    en: {
      region: 'South',
      tagline: 'Crisp mountain air, dizzying Tundavala escarpments, and warm highland hospitality.',
      descriptionKey:
        'Tundavala Gap (1,200m cliff drop), Christ the King of Lubango, Nossa Senhora do Monte Waterfalls, Bicuar National Park, Humpata Plateau, and rich Mumuíla heritage.',
      highlights: [
        'Tundavala Gap Escarpment (1,200m Drop)',
        'Christ the King Monument in Lubango',
        'Nossa Senhora do Monte Waterfalls',
        'Bicuar National Park',
        'Humpata Plateau & Mumuíla Culture',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Sunrise at Tundavala Gap',
          description:
            'Take in the dramatic 1,000+ meter cliff edge with endless views stretching across the Bibala plains.',
          activityType: 'Panorama & Nature',
        },
        afternoon: {
          title: 'Nossa Senhora do Monte Waterfalls & Humpata',
          description:
            'Explore the natural cascades, mountain chapel, and cool scenic trails across the Humpata plateau.',
          activityType: 'Nature & Trails',
        },
        evening: {
          title: 'Christ the King & Highland Gastronomy',
          description:
            'Ascend to the Christ the King monument and dine at one of Lubango’s renowned highland restaurants.',
          activityType: 'Culture & Gastronomy',
        },
      },
    },
    fr: {
      region: 'Sud',
      tagline: 'Air pur des montagnes, falaises vertigineuses de Tundavala et hospitalité des hauts plateaux.',
      descriptionKey:
        'Faille de Tundavala (chute de 1 200 m), Christ Roi de Lubango, cascades de Nossa Senhora do Monte, Parc National de Bicuar, plateau de Humpata et culture Mumuíla.',
      highlights: [
        'Faille de Tundavala (1 200 m de dénivelé)',
        'Christ Roi de Lubango',
        'Cascades de Nossa Senhora do Monte',
        'Parc National de Bicuar',
        'Plateau de Humpata & Culture Mumuíla',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Lever du Soleil à la Faille de Tundavala',
          description:
            'Contemplation du précipice de plus de 1 000 mètres avec une vue infinie sur les plaines de Bibala.',
          activityType: 'Panorama & Nature',
        },
        afternoon: {
          title: 'Cascades de Nossa Senhora do Monte & Humpata',
          description:
            'Balade vers les cascades naturelles, la chapelle de montagne et les sentiers frais du plateau de Humpata.',
          activityType: 'Nature & Sentiers',
        },
        evening: {
          title: 'Visite du Christ Roi & Gastronomie du Plateau',
          description:
            'Montée au monument du Christ Roi suivie d’un dîner dans un restaurant renommé de Lubango.',
          activityType: 'Culture & Gastronomie',
        },
      },
    },
  },
  benguela: {
    en: {
      region: 'Center',
      tagline: 'The City of Red Acacias and Angola’s most welcoming blue bays.',
      descriptionKey:
        'Baía Azul, Caotinha Beach, Praia Morena, preserved historic architecture, Lobito Restinga peninsula, and the historic Benguela Railway.',
      highlights: [
        'Baía Azul & Caotinha Beach',
        'Restinga Peninsula & Port of Lobito',
        'Praia Morena & Palace of the Acacias',
        'São Pedro da Catumbela Lighthouse',
        'Historic Benguela Railway (CFB)',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Swim at Baía Azul and Caotinha',
          description:
            'Morning ocean swim in sheltered golden-sand bays with crystal-clear water flanked by cliffs.',
          activityType: 'Sun & Sea',
        },
        afternoon: {
          title: 'Stroll Along Lobito’s Restinga Peninsula',
          description:
            'Fresh seafood lunch and scenic walk along the Restinga watching flamingos and harbor vessels.',
          activityType: 'Coastal Walk',
        },
        evening: {
          title: 'Historic Red Acacias Center',
          description:
            'Evening stroll through Benguela’s historic squares at sunset paired with traditional sweets.',
          activityType: 'Urban Heritage',
        },
      },
    },
    fr: {
      region: 'Centre',
      tagline: 'La cité des Acacias Rouges et des plages bleues les plus accueillantes d’Angola.',
      descriptionKey:
        'Baía Azul, Plage de Caotinha, Praia Morena, architecture historique préservée, presqu’île de Restinga à Lobito et Chemin de Fer de Benguela.',
      highlights: [
        'Baía Azul & Plage de Caotinha',
        'Restinga & Port de Lobito',
        'Praia Morena & Palais des Acacias',
        'Phare de São Pedro da Catumbela',
        'Chemin de Fer Historique de Benguela',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Baignade à Baía Azul et Caotinha',
          description:
            'Matinée de baignade dans des plages aux eaux cristallines et sable doré abritées par les falaises.',
          activityType: 'Soleil & Mer',
        },
        afternoon: {
          title: 'Promenade sur la Restinga de Lobito',
          description:
            'Déjeuner de fruits de mer et balade sur la péninsule en observant flamants roses et navires.',
          activityType: 'Balade Côtière',
        },
        evening: {
          title: 'Centre Historique des Acacias',
          description:
            'Promenade sur les places historiques de Benguela au coucher du soleil et dégustation de douceurs locales.',
          activityType: 'Patrimoine Urbain',
        },
      },
    },
  },
  cabinda: {
    en: {
      region: 'North',
      tagline: 'Sanctuary of the Mayombe equatorial rainforest and ancient Chiloango estuary artistry.',
      descriptionKey:
        'Virgin Mayombe rainforest with towering centenary trees and rich primate wildlife, traditional wood & plant-ivory carving, and Massabi Lagoon.',
      highlights: [
        'Mayombe Equatorial Forest',
        'Massabi Lagoon & Mandarim Beach',
        'Chiloango River Mouth',
        'Simulambuco Monument & Kakongo Reserve',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Botanical Trail in Mayombe Forest',
          description:
            'Guided walk beneath dense rainforest canopies and ancient trees with exotic birdwatching.',
          activityType: 'Equatorial Forest',
        },
        afternoon: {
          title: 'Traditional Artisan Villages',
          description:
            'Meet master woodcarvers and explore the traditional sculptural heritage of Cabinda.',
          activityType: 'Crafts & Traditions',
        },
        evening: {
          title: 'Saka-Saka & Chiloango Fish Dinner',
          description:
            'Taste regional dishes made with fresh cassava, seasoned cassava leaves, and local river catch.',
          activityType: 'Local Cuisine',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'Sanctuaire de la forêt équatoriale du Mayombe et art millénaire du Chiloango.',
      descriptionKey:
        'Forêt vierge du Mayombe aux arbres séculaires et faune primate, artisanat traditionnel sculpté et lagune de Massabi.',
      highlights: [
        'Forêt du Mayombe',
        'Lagune de Massabi & Plage de Mandarim',
        'Embouchure du Fleuve Chiloango',
        'Monument de Simulambuco & Réserve de Kakongo',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Sentier Botanique au Mayombe',
          description:
            'Randonnée guidée sous la canopée dense des arbres centenaires avec observation d’oiseaux exotiques.',
          activityType: 'Forêt Équatoriale',
        },
        afternoon: {
          title: 'Villages d’Artisanat Traditionnel',
          description:
            'Rencontre avec les maîtres sculpteurs sur bois et découverte de l’art traditionnel de Cabinda.',
          activityType: 'Artisanat & Traditions',
        },
        evening: {
          title: 'Dîner de Saka-Saka et Poisson du Chiloango',
          description:
            'Dégustation de mets locaux à base de manioc frais, feuilles préparées et poissons du fleuve.',
          activityType: 'Cuisine Locale',
        },
      },
    },
  },
  bengo: {
    en: {
      region: 'North',
      tagline: 'Riverine gateway, tropical orchards, and serene inland lagoons.',
      descriptionKey:
        'Ocean beaches of Pambala and Santiago, Panguila and Ibendo lagoons, Mabubas Dam, and lush tropical fruit valleys around Caxito.',
      highlights: [
        'Pambala & Santiago Beaches',
        'Panguila & Ibendo Lagoons',
        'Mabubas Dam',
        'Kibinda Reserve & Caxito',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Boat Ride Across River Lagoons',
          description: 'Peaceful navigation along the lagoons of the Dande River basin.',
          activityType: 'Rivers & Lagoons',
        },
        afternoon: {
          title: 'Tropical Fruit Farm Visit',
          description: 'Fresh tasting of locally grown mangoes, bananas, and tropical produce.',
          activityType: 'Agritourism',
        },
        evening: {
          title: 'Sunset on Pambala Beach',
          description: 'Relaxing seaside evening with freshly grilled coastal fish.',
          activityType: 'Coastal Leisure',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'Porte fluviale, plantations tropicales et lagunes préservées.',
      descriptionKey:
        'Plages océaniques de Pambala et Santiago, lagunes de Panguila et d’Ibendo, barrage des Mabubas et fertiles vallées agricoles de Caxito.',
      highlights: [
        'Plages de Pambala & Santiago',
        'Lagunes de Panguila & d’Ibendo',
        'Barrage des Mabubas',
        'Réserve de Kibinda & Caxito',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Balade sur les Lagunes Fluviales',
          description: 'Navigation paisible à travers les lagunes du bassin du fleuve Dande.',
          activityType: 'Rivières & Lagunes',
        },
        afternoon: {
          title: 'Visite des Vergers Tropicaux',
          description: 'Dégustation de mangues, bananes et fruits frais récoltés sur place.',
          activityType: 'Agrotourisme',
        },
        evening: {
          title: 'Coucher de Soleil à la Plage de Pambala',
          description: 'Fin d’après-midi au bord de l’océan avec poisson grillé du jour.',
          activityType: 'Loisirs Maritimes',
        },
      },
    },
  },
  bie: {
    en: {
      region: 'Center',
      tagline: 'The geographic heart of Angola and crystal-clear central headwaters.',
      descriptionKey:
        'Angola’s exact geodesic center, sacred river sources, and the resilient cultural heritage of Cuito.',
      highlights: [
        'Cuemba River Waterfalls',
        'Camacupa Geodesic Center',
        'Monument to the Heroes of Cuito',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Visit the Geodesic Center',
          description: 'Expedition to the monument marking the exact geographic center of Angola.',
          activityType: 'Geography & History',
        },
        afternoon: {
          title: 'Cuemba Waterfalls Picnic',
          description: 'Eco-friendly lakeside picnic alongside the cascading river falls.',
          activityType: 'Nature',
        },
        evening: {
          title: 'Highland Cultural Dinner in Cuito',
          description: 'Central plateau cuisine paired with warm local hospitality.',
          activityType: 'Gastronomy',
        },
      },
    },
    fr: {
      region: 'Centre',
      tagline: 'Le cœur géographique et les sources limpides du centre de l’Angola.',
      descriptionKey:
        'Centre géodésique exact de l’Angola, sources fluviales sacrées et mémoire historique remarquable de Cuito.',
      highlights: [
        'Chutes du Fleuve Cuemba',
        'Centre Géodésique de Camacupa',
        'Monument aux Héros de Cuito',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Visite du Centre Géodésique',
          description: 'Expédition jusqu’au point marquant le centre géographique exact de l’Angola.',
          activityType: 'Géographie & Histoire',
        },
        afternoon: {
          title: 'Cascades du Cuemba',
          description: 'Pique-nique écologique au bord des chutes du fleuve.',
          activityType: 'Nature',
        },
        evening: {
          title: 'Dîner Culturel à Cuito',
          description: 'Saveurs du plateau central et accueil chaleureux.',
          activityType: 'Gastronomie',
        },
      },
    },
  },
  cuando: {
    en: {
      region: 'South',
      tagline: 'Vast untouched wildlife sanctuaries along the Okavango river corridors.',
      descriptionKey:
        'Luengue-Luiana and Mavinga National Parks, unspoiled savannahs, and cross-border elephant migration corridors.',
      highlights: [
        'Luengue-Luiana National Park',
        'Cuando River Basin',
        '4x4 Wilderness Safari Routes',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Savannah Photographic Safari',
          description: 'Early morning spotting of native wildlife and rare birdlife.',
          activityType: 'Safari',
        },
        afternoon: {
          title: 'River Channel Boating',
          description: 'Scenic boat excursion along the crystal channels of the Cuando River.',
          activityType: 'Ecotourism',
        },
        evening: {
          title: 'Camping Under Clear African Skies',
          description: 'Campfire stories beneath one of the clearest starry skies in Africa.',
          activityType: 'Wilderness Camp',
        },
      },
    },
    fr: {
      region: 'Sud',
      tagline: 'Vastes sanctuaires de faune sauvage le long des couloirs de l’Okavango.',
      descriptionKey:
        'Parcs Nationaux de Luengue-Luiana et Mavinga, savanes préservées et corridors migratoires d’éléphants.',
      highlights: [
        'Parc National de Luengue-Luiana',
        'Bassin du Fleuve Cuando',
        'Circuits Safari 4x4',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Safari Photo dans les Savanes',
          description: 'Observation matinale de la faune sauvage et des oiseaux rares.',
          activityType: 'Safari',
        },
        afternoon: {
          title: 'Navigation sur les Canaux Fluviaux',
          description: 'Excursion en bateau sur les eaux claires du fleuve Cuando.',
          activityType: 'Écotourisme',
        },
        evening: {
          title: 'Bivouac sous le Ciel Étoilé',
          description: 'Feu de camp et récits sous l’un des ciels les plus purs d’Afrique.',
          activityType: 'Bivouac Nature',
        },
      },
    },
  },
  cubango: {
    en: {
      region: 'South',
      tagline: 'Crystal southern rivers, miombo woodlands, and enduring hospitality.',
      descriptionKey:
        'Cuebe and Cubango rivers, lush Miombo forests, and historic river crossings in southern Angola.',
      highlights: [
        'Cuebe River in Menongue',
        'Nganguela Cultural Communities',
        'Cubango River Corridor',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Cuebe Riverside Walk',
          description: 'Refreshing morning trail along the riverbank.',
          activityType: 'River Nature',
        },
        afternoon: {
          title: 'Cultural Tour of Menongue',
          description: 'Explore traditional markets and handcrafted wooden artifacts.',
          activityType: 'Culture',
        },
        evening: {
          title: 'Traditional Funje & Regional Dinner',
          description: 'Authentic interior flavors served with warm hospitality.',
          activityType: 'Gastronomy',
        },
      },
    },
    fr: {
      region: 'Sud',
      tagline: 'Rivières cristallines du sud, forêts de Miombo et hospitalité traditionnelle.',
      descriptionKey:
        'Fleuves Cuebe et Cubango, forêts de Miombo et ponts historiques du sud de l’Angola.',
      highlights: [
        'Fleuve Cuebe à Menongue',
        'Communautés Traditionnelles Nganguela',
        'Corridor du Cubango',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Promenade sur les Rives du Cuebe',
          description: 'Marche matinale au frais le long du cours d’eau.',
          activityType: 'Nature Fluviale',
        },
        afternoon: {
          title: 'Visite Culturelle à Menongue',
          description: 'Découverte des marchés traditionnels et de l’artisanat sur bois.',
          activityType: 'Culture',
        },
        evening: {
          title: 'Dîner de Funje et Spécialités Régionales',
          description: 'Cuisine authentique servie avec l’hospitalité locale.',
          activityType: 'Gastronomie',
        },
      },
    },
  },
  'cuanza-norte': {
    en: {
      region: 'North',
      tagline: 'Angola’s botanical oasis, cloud-kissed ridges, and emerald coffee hills.',
      descriptionKey:
        'Kilombo Botanical Garden, Camabatela highland rainforest, and lush mountainous horizons.',
      highlights: ['Kilombo Botanical Center', 'Camabatela Plateau', 'Golungo Alto Viewpoint'],
      suggestedItinerary: {
        morning: {
          title: 'Flower Trail in Kilombo Gardens',
          description: 'Walk among rare orchids and exotic tree species from across the world.',
          activityType: 'Botany',
        },
        afternoon: {
          title: 'Historic Coffee Estates Route',
          description: 'Explore the coffee heritage around Golungo Alto.',
          activityType: 'Coffee Heritage',
        },
        evening: {
          title: 'Mountain Retreat in Ndalatando',
          description: 'Mild evening climate paired with cozy regional dining.',
          activityType: 'Retreat',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'Oasis botanique de l’Angola, forêts verdoyantes et belvédères dans les nuages.',
      descriptionKey:
        'Centre Botanique de Kilombo, forêt tropicale de Camabatela et paysages montagneux verdoyants.',
      highlights: [
        'Centre Botanique de Kilombo',
        'Plateau de Camabatela',
        'Belvédère de Golungo Alto',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Sentier des Fleurs à Kilombo',
          description: 'Balade parmi les orchidées et arbres rares du monde entier.',
          activityType: 'Botanique',
        },
        afternoon: {
          title: 'Route des Anciennes Plantations de Café',
          description: 'Histoire du café à Golungo Alto.',
          activityType: 'Histoire du Café',
        },
        evening: {
          title: 'Détente dans les Montagnes de Ndalatando',
          description: 'Climat doux et gastronomie accueillante.',
          activityType: 'Détente',
        },
      },
    },
  },
  'cuanza-sul': {
    en: {
      region: 'Center',
      tagline: 'Dreamlike cascades, dramatic coastal cliffs, and historic coffee valleys.',
      descriptionKey:
        'Spectacular Binga Waterfalls on the Queve River, Calulo thermal springs, and Atlantic cliff beaches around Sumbe.',
      highlights: [
        'Binga Waterfalls (Queve River)',
        'Sumbe & Porto Amboim Beaches',
        'Calulo Thermal Springs & Fort',
        'Seles Caves & Cachoeira Falls',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Swim at Binga Waterfalls',
          description: 'Refreshing dip beneath the cascading falls of the Queve River.',
          activityType: 'Waterfalls',
        },
        afternoon: {
          title: 'Porto Amboim Coastal Cliffs',
          description: 'Panoramic Atlantic Ocean vistas from atop the western sea cliffs.',
          activityType: 'Scenic Coast',
        },
        evening: {
          title: 'Seafood Feast in Sumbe',
          description: 'Fresh tiger prawns and grilled lobster by the beach.',
          activityType: 'Seafood',
        },
      },
    },
    fr: {
      region: 'Centre',
      tagline: 'Cascades de rêve, plages à falaises et caféières historiques.',
      descriptionKey:
        'Spectaculaires cascades de Binga sur le fleuve Queve, eaux thermales de Calulo et plages océaniques de Sumbe.',
      highlights: [
        'Cascades de Binga (Fleuve Queve)',
        'Plages de Sumbe & Porto Amboim',
        'Thermes et Fortin de Calulo',
        'Grottes de Seles & Cascade da Cachoeira',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Baignade aux Cascades de Binga',
          description: 'Plongeon vivifiant au pied des cascades du fleuve Queve.',
          activityType: 'Cascades',
        },
        afternoon: {
          title: 'Falaises de Porto Amboim',
          description: 'Vue panoramique sur l’océan depuis les hautes falaises.',
          activityType: 'Côte Panoramique',
        },
        evening: {
          title: 'Plateau de Fruits de Mer à Sumbe',
          description: 'Crevettes tigrées et langouste fraîche face à la mer.',
          activityType: 'Fruits de Mer',
        },
      },
    },
  },
  cunene: {
    en: {
      region: 'South',
      tagline: 'Century-old baobabs, the epic Cunene River, and the legacy of King Mandume.',
      descriptionKey:
        'Mighty Ruacaná Falls, King Mandume ya Ndemufayo Memorial, and rich Ovambo pastoral traditions.',
      highlights: [
        'Ruacaná Falls (Cunene River)',
        'King Mandume Memorial',
        'Ondjiva Ancient Baobab Plains',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Visit to King Mandume Memorial',
          description: 'Pay tribute to the legendary king of southern resistance.',
          activityType: 'Historical Memory',
        },
        afternoon: {
          title: 'Expedition to Ruacaná Falls',
          description: 'Witness the thundering water curtain spanning Angola and Namibia.',
          activityType: 'Waterfalls',
        },
        evening: {
          title: 'Dusk Gathering Under Baobabs',
          description: 'Traditional music and storytelling beneath ancient baobab trees.',
          activityType: 'Cultural Heritage',
        },
      },
    },
    fr: {
      region: 'Sud',
      tagline: 'Baobabs séculaires, fleuve Cunene épique et bravoure du Roi Mandume.',
      descriptionKey:
        'Majestueuses chutes de Ruacaná, Mémorial du Roi Mandume ya Ndemufayo et culture pastorale Ovambo.',
      highlights: [
        'Chutes de Ruacaná (Cunene)',
        'Mémorial du Roi Mandume',
        'Plaines aux Baobabs d’Ondjiva',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Visite du Mémorial de Mandume',
          description: 'Hommage au roi légendaire de la résistance du sud.',
          activityType: 'Mémoire Historique',
        },
        afternoon: {
          title: 'Expédition aux Chutes de Ruacaná',
          description: 'Impressionnante muraille d’eau entre l’Angola et la Namibie.',
          activityType: 'Chutes d’Eau',
        },
        evening: {
          title: 'Rencontre au Crépuscule sous les Baobabs',
          description: 'Musique et récits traditionnels à l’ombre des baobabs.',
          activityType: 'Patrimoine Culturel',
        },
      },
    },
  },
  huambo: {
    en: {
      region: 'Center',
      tagline: 'The Garden City, eternal spring climate, and Angola’s highest mountain peak.',
      descriptionKey:
        'Mount Moco (2,620m summit), Cuando reservoir lake, manicured public gardens, and modernist avenues.',
      highlights: [
        'Mount Moco (Highest Peak in Angola)',
        'Cuando Reservoir & Dam',
        'Nganda e Kawe Rock Monolith',
        'Chingo Forest Reserve & Culture Garden',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Mount Moco Highland Trek',
          description: 'Guided climb through Afromontane valleys rich with rare birds and orchids.',
          activityType: 'Mountaineering',
        },
        afternoon: {
          title: 'Kayaking on Cuando Lake',
          description: 'Quiet kayaking and lakeside relaxation along the reservoir shores.',
          activityType: 'Lakes & Mountains',
        },
        evening: {
          title: 'Huambo Dried-Fish Calulu Dinner',
          description: 'Hearty central plateau cuisine in a welcoming highland setting.',
          activityType: 'Regional Dinner',
        },
      },
    },
    fr: {
      region: 'Centre',
      tagline: 'La Ville Jardin, climat printanier et point culminant de l’Angola.',
      descriptionKey:
        'Mont Moco (2 620 m d’altitude), lac de retenue du Cuando, vastes jardins et architecture moderniste.',
      highlights: [
        'Mont Moco (Point Culminant d’Angola)',
        'Lac & Barrage du Cuando',
        'Rocher de Nganda e Kawe',
        'Parc Forestier de Chingo & Jardin de la Culture',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Ascension du Mont Moco',
          description: 'Randonnée entre orchidées et oiseaux rares vers le sommet de l’Angola.',
          activityType: 'Alpinisme & Randonnée',
        },
        afternoon: {
          title: 'Balade sur les Lacs du Cuando',
          description: 'Sortie en kayak et détente sur les berges du lac.',
          activityType: 'Lacs & Montagnes',
        },
        evening: {
          title: 'Gastronomie du Huambo et Calulu au Poisson Séché',
          description: 'Cuisine généreuse du plateau central dans une ambiance chaleureuse.',
          activityType: 'Dîner Régional',
        },
      },
    },
  },
  'icolo-e-bengo': {
    en: {
      region: 'North',
      tagline: 'National historical memory and the tranquil waters of Lalama Lagoon.',
      descriptionKey:
        'Birthplace of Angola’s first president, Dr. António Agostinho Neto, Lalama Lagoon, and the lower Kwanza Riverbanks.',
      highlights: [
        'Agostinho Neto Cultural Center in Catete',
        'Lalama Lagoon',
        'Barra do Kwanza & Kissama National Park',
        'Quifangondo Historic Memorial',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Catete Historical Circuit',
          description: 'Visit the memorial house and national independence historical archives.',
          activityType: 'History',
        },
        afternoon: {
          title: 'Ecotourism at Lalama Lagoon',
          description: 'Peaceful waterside walk and heron birdwatching.',
          activityType: 'Lagoons',
        },
        evening: {
          title: 'River Fish & Roasted Cassava',
          description: 'Rustic riverside meal overlooking the Kwanza River.',
          activityType: 'Riverside Gastronomy',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'Mémoire historique nationale et eaux paisibles de la lagune de Lalama.',
      descriptionKey:
        'Berceau du premier président de l’Angola, Dr António Agostinho Neto, lagune de Lalama et rives du fleuve Kwanza.',
      highlights: [
        'Centre Culturel Agostinho Neto à Catete',
        'Lagune de Lalama',
        'Barra do Kwanza & Parc National de Kissama',
        'Mémorial Historique de Quifangondo',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Circuit Historique à Catete',
          description: 'Visite de la maison mémoriale et des archives historiques.',
          activityType: 'Histoire',
        },
        afternoon: {
          title: 'Écotourisme à la Lagune de Lalama',
          description: 'Balade contemplative et observation des hérons.',
          activityType: 'Lagunes',
        },
        evening: {
          title: 'Poisson du Fleuve et Manioc Grillé',
          description: 'Repas champêtre au bord du fleuve Kwanza.',
          activityType: 'Gastronomie Fluviale',
        },
      },
    },
  },
  'lunda-norte': {
    en: {
      region: 'East',
      tagline: 'Cradle of “The Thinker” sculpture and treasure house of Chokwe art.',
      descriptionKey:
        'Dundo Regional Museum housing one of Africa’s finest ethnographic collections, alongside Congo Basin tributaries.',
      highlights: [
        'Dundo Regional Museum',
        'Luachimo River Waterfalls',
        'Chokwe Cultural Sanctuaries',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Immersion at Dundo Museum',
          description: 'Admire Cikunza ceremonial masks and traditional “O Pensador” Chokwe carvings.',
          activityType: 'African Art',
        },
        afternoon: {
          title: 'Luachimo River Waterfalls',
          description: 'Gallery-forest walk leading to roaring river rapids.',
          activityType: 'Eastern Rivers',
        },
        evening: {
          title: 'Oral History & Chokwe Proverbs',
          description: 'Evening storytelling and cultural proverbs with local elders.',
          activityType: 'Oral Tradition',
        },
      },
    },
    fr: {
      region: 'Est',
      tagline: 'Berceau de la sculpture « Le Penseur » et joyau de l’art Chokwe.',
      descriptionKey:
        'Musée Régional de Dundo abritant l’une des plus grandes collections ethnographiques d’Afrique et rivières du bassin du Congo.',
      highlights: [
        'Musée Régional de Dundo',
        'Chutes du Fleuve Luachimo',
        'Sanctuaires Traditionnels Chokwe',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Immersion au Musée de Dundo',
          description: 'Découverte des masques Cikunza et de la statuaire traditionnelle du « Penseur ».',
          activityType: 'Art Africain',
        },
        afternoon: {
          title: 'Chutes du Fleuve Luachimo',
          description: 'Randonnée en forêt-galerie jusqu’aux rapides du fleuve.',
          activityType: 'Rivières de l’Est',
        },
        evening: {
          title: 'Échange avec les Sages Traditionnels',
          description: 'Partage de proverbes et de récits du peuple Lunda-Chokwe.',
          activityType: 'Tradition Orale',
        },
      },
    },
  },
  'lunda-sul': {
    en: {
      region: 'East',
      tagline: 'River vistas of the Chicapa Falls and the vibrant rhythm of eastern Angola.',
      descriptionKey:
        'Chicapa Waterfalls, exquisite basketry and wrought-iron craftsmanship, and wooded eastern savannahs.',
      highlights: ['Chicapa River Waterfalls', 'Saurimo Craft Center', 'Catoca Park'],
      suggestedItinerary: {
        morning: {
          title: 'Chicapa Falls Overlook',
          description: 'Marvel at the rushing waterfalls carving through the rocky gorge.',
          activityType: 'River Geology',
        },
        afternoon: {
          title: 'Basketry & Woodcarving Fair',
          description: 'Browse authentic handcrafted pieces directly from local artisans.',
          activityType: 'Cultural Crafts',
        },
        evening: {
          title: 'Traditional Music & Dinner in Saurimo',
          description: 'Evening of regional rhythms and authentic eastern dishes.',
          activityType: 'Cultural Evening',
        },
      },
    },
    fr: {
      region: 'Est',
      tagline: 'Paysages fluviaux du fleuve Chicapa et rythme vibrant de l’Est.',
      descriptionKey:
        'Chutes de Chicapa, artisanat raffiné de vannerie et fer forgé, et savanes arborées.',
      highlights: [
        'Chutes du Fleuve Chicapa',
        'Centre Artisanal de Saurimo',
        'Parc de Catoca',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Belvédère de Chicapa',
          description: 'Admirer la puissance des chutes et du canyon rocheux.',
          activityType: 'Géologie Fluviale',
        },
        afternoon: {
          title: 'Foire de Vannerie et Sculpture',
          description: 'Découverte de pièces authentiques réalisées par les artisans locaux.',
          activityType: 'Artisanat Culturel',
        },
        evening: {
          title: 'Musique Traditionnelle et Dîner Typique',
          description: 'Soirée rythmée et gastronomie traditionnelle de Saurimo.',
          activityType: 'Soirée Culturelle',
        },
      },
    },
  },
  moxico: {
    en: {
      region: 'East',
      tagline: 'Boundless plains, mystical Lake Dilolo, and headwaters of the Zambezi.',
      descriptionKey:
        'Angola’s largest province by territory, Cameia National Park, and the legendary Lake Dilolo steeped in ancestral folklore.',
      highlights: [
        'Lake Dilolo (Largest Freshwater Lake in Angola)',
        'Cameia National Park',
        'Luena & Peace Monument',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Boat Expedition on Lake Dilolo',
          description: 'Glide across the tranquil waters of Angola’s sacred freshwater lake.',
          activityType: 'Lakes & Legends',
        },
        afternoon: {
          title: 'Wildlife Viewing in Cameia Park',
          description: 'Explore seasonal floodplains home to antelopes and migratory birds.',
          activityType: 'National Park',
        },
        evening: {
          title: 'Dinner in the City of Peace (Luena)',
          description: 'Fresh river catch served with fine eastern cassava meal.',
          activityType: 'Local Dinner',
        },
      },
    },
    fr: {
      region: 'Est',
      tagline: 'Plaines infinies, mythique Lac Dilolo et sources du Zambèze.',
      descriptionKey:
        'Plus grande province d’Angola, Parc National de Cameia et énigmatique Lac Dilolo entouré de légendes ancestrales.',
      highlights: [
        'Lac Dilolo (Plus grand lac d’eau douce)',
        'Parc National de Cameia',
        'Luena & Monument de la Paix',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Expédition au Lac Dilolo',
          description: 'Traversée en bateau sur les eaux paisibles du lac sacré.',
          activityType: 'Lacs & Légendes',
        },
        afternoon: {
          title: 'Observation de la Faune à Cameia',
          description: 'Plaines inondées abritant antilopes et oiseaux migrateurs.',
          activityType: 'Parc National',
        },
        evening: {
          title: 'Dîner dans la Ville de la Paix (Luena)',
          description: 'Poisson d’eau douce et farine fine de manioc.',
          activityType: 'Dîner Local',
        },
      },
    },
  },
  'moxico-leste': {
    en: {
      region: 'East',
      tagline: 'Upper Zambezi river frontiers and the vivid masquerades of the Luvale people.',
      descriptionKey:
        'Upper reaches of the Zambezi River, dense eastern woodlands, and UNESCO-recognized Likishi cultural dances.',
      highlights: [
        'Upper Zambezi Riverbanks',
        'Historic Cazombo',
        'Likishi Ritual Masquerade Dances',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Dugout Canoe Crossing on the Zambezi',
          description: 'Authentic traditional river navigation experience.',
          activityType: 'River Navigation',
        },
        afternoon: {
          title: 'Traditional Likishi Masquerade',
          description: 'Cultural demonstration of vibrant Likishi costumes and dances.',
          activityType: 'Intangible Heritage',
        },
        evening: {
          title: 'Sunset on the Upper Zambezi',
          description: 'Unmatched serenity at the far eastern edge of Angola.',
          activityType: 'Untamed Nature',
        },
      },
    },
    fr: {
      region: 'Est',
      tagline: 'Frontières fluviales du Haut-Zambèze et danses traditionnelles du peuple Luvale.',
      descriptionKey:
        'Cours supérieur du fleuve Zambèze, forêts denses et célébrations culturelles du Likishi.',
      highlights: [
        'Rives du Haut-Zambèze',
        'Cazombo Historique',
        'Rituels et Danses du Likishi',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Traversée en Pirogue sur le Zambèze',
          description: 'Expérience authentique de navigation fluviale traditionnelle.',
          activityType: 'Navigation Fluviale',
        },
        afternoon: {
          title: 'Célébration Traditionnelle de Masques',
          description: 'Démonstration des costumes et danses rituelles du Likishi.',
          activityType: 'Patrimoine Immatériel',
        },
        evening: {
          title: 'Coucher de Soleil sur le Haut-Zambèze',
          description: 'Sérénité absolue à l’extrême est angolais.',
          activityType: 'Nature Sauvage',
        },
      },
    },
  },
  uige: {
    en: {
      region: 'North',
      tagline: 'Land of aromatic Robusta coffee, hidden grottos, and emerald waterfalls.',
      descriptionKey:
        'Mystical Nzenzo Caves and cerulean blue lagoon, Quipedro Waterfalls, and historic northern coffee estates.',
      highlights: [
        'Nzenzo Caves & Blue Lagoon',
        'Quipedro & Bombo Waterfalls',
        'Red Bean Coffee Estates Route',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Explore Nzenzo Caves & Lagoon',
          description: 'Visit the crystal-blue underground lagoon framed by limestone formations.',
          activityType: 'Caves & Lagoons',
        },
        afternoon: {
          title: 'Uíge Coffee Tasting Tour',
          description: 'Learn how Robusta coffee beans are harvested, sun-dried, and roasted.',
          activityType: 'Coffee Culture',
        },
        evening: {
          title: 'Traditional Bakongo Meal',
          description: 'Savory dishes featuring smoked fish, cassava, and roasted peanut sauce.',
          activityType: 'Bakongo Cuisine',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'La terre du café aromatique, des grottes secrètes et cascades verdoyantes.',
      descriptionKey:
        'Mystiques Grottes et Lagune de Nzenzo aux eaux bleu azur, chutes de Quipedro et plantations historiques de café Robusta.',
      highlights: [
        'Grottes et Lagune Bleue de Nzenzo',
        'Chutes de Quipedro et Bombo',
        'Routes Rurales du Café',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Exploration de la Lagune de Nzenzo',
          description: 'Visite de la lagune cristalline entourée de roches calcaires et de légendes.',
          activityType: 'Grottes & Lagunes',
        },
        afternoon: {
          title: 'Dégustation du Café d’Uíge',
          description: 'Découverte de la récolte, du séchage et de la torréfaction du café Robusta.',
          activityType: 'Culture du Café',
        },
        evening: {
          title: 'Repas Traditionnel Bakongo',
          description: 'Plats savoureux au poisson séché, manioc et sauce à l’arachide.',
          activityType: 'Cuisine Bakongo',
        },
      },
    },
  },
  zaire: {
    en: {
      region: 'North',
      tagline: 'Capital of the Kingdom of Kongo (UNESCO) and the meeting of the Congo River and the sea.',
      descriptionKey:
        'Mbanza Kongo (UNESCO World Heritage), venerable ruins of Kulumbimbi Cathedral, sacred Yala Nkuw tree, and the mighty Congo River mouth in Soyo.',
      highlights: [
        'Historic Center of Mbanza Kongo (UNESCO)',
        'Ruins of Kulumbimbi (1548 Cathedral)',
        'Sacred Yala Nkuw Tree',
        'Congo River Mouth & Ponta do Padrão in Soyo',
      ],
      suggestedItinerary: {
        morning: {
          title: 'UNESCO Heritage Walking Circuit',
          description:
            'Explore the oldest cathedral ruins in Sub-Saharan Africa and the Museum of the Kings of Kongo.',
          activityType: 'World Heritage',
        },
        afternoon: {
          title: 'Soyo & Congo River Estuary Boat Trip',
          description:
            'Motorboat tour where the mighty Congo (Zaire) River meets the Atlantic Ocean.',
          activityType: 'Rivers & Ocean',
        },
        evening: {
          title: 'Estuary Seafood Dinner in Soyo',
          description: 'Fresh crab and noble estuary fish served overlooking the river mouth.',
          activityType: 'Coastal Gastronomy',
        },
      },
    },
    fr: {
      region: 'Nord',
      tagline: 'Capitale du Royaume du Kongo (UNESCO) et rencontre du fleuve Zaïre avec l’océan.',
      descriptionKey:
        'Mbanza Kongo (Patrimoine Mondial UNESCO), ruines de la cathédrale de Kulumbimbi, arbre sacré Yala Nkuw et embouchure du fleuve à Soyo.',
      highlights: [
        'Centre Historique de Mbanza Kongo (UNESCO)',
        'Ruines de Kulumbimbi (Cathédrale de 1548)',
        'Arbre Sacré Yala Nkuw',
        'Embouchure du Fleuve Zaïre & Ponta do Padrão',
      ],
      suggestedItinerary: {
        morning: {
          title: 'Circuit Historique UNESCO',
          description:
            'Visite des ruines de la première cathédrale d’Afrique subsaharienne et du musée des Rois du Kongo.',
          activityType: 'Patrimoine Mondial',
        },
        afternoon: {
          title: 'Cap sur Soyo et l’Embouchure du Fleuve',
          description:
            'Sortie en bateau là où l’imposant fleuve rejoint l’océan Atlantique.',
          activityType: 'Fleuve & Océan',
        },
        evening: {
          title: 'Dîner de Fruits de Mer à Soyo',
          description: 'Crabe frais et poissons nobles de l’estuaire face au fleuve.',
          activityType: 'Gastronomie Côtière',
        },
      },
    },
  },
};

export function getLocalizedProvince(prov: ProvinceItem, lang: Language): ProvinceItem {
  if (lang === 'pt') return prov;
  const tr = PROVINCE_TRANSLATIONS[prov.id]?.[lang];
  if (!tr) {
    return {
      ...prov,
      region: getLocalizedRegion(prov.region, lang) as ProvinceItem['region'],
    };
  }
  return {
    ...prov,
    region: tr.region as ProvinceItem['region'],
    tagline: tr.tagline,
    descriptionKey: tr.descriptionKey,
    highlights: tr.highlights,
    suggestedItinerary: tr.suggestedItinerary,
  };
}

const SAMPLE_VERIFIED_TR: Record<
  string,
  {
    en: { referencePoint: string; priceUnitKey: string };
    fr: { referencePoint: string; priceUnitKey: string };
  }
> = {
  'demo-1': {
    en: {
      referencePoint: '400m from Mussulo boarding pier, south jetty',
      priceUnitKey: 'per night',
    },
    fr: {
      referencePoint: 'À 400 m de l’embarcadère de Mussulo, ponton sud',
      priceUnitKey: 'par nuit',
    },
  },
  'demo-2': {
    en: {
      referencePoint: 'Km 24 on Namibe-Lubango National Road, Serra da Leba hillside',
      priceUnitKey: 'per night',
    },
    fr: {
      referencePoint: 'Km 24 route Namibe-Lubango, versant de Serra da Leba',
      priceUnitKey: 'par nuit',
    },
  },
  'demo-3': {
    en: {
      referencePoint: 'North entrance gate of Kalandula Park',
      priceUnitKey: 'per person',
    },
    fr: {
      referencePoint: 'Portail d’entrée nord du parc de Kalandula',
      priceUnitKey: 'par personne',
    },
  },
  'demo-4': {
    en: {
      referencePoint: '800m from the main Tundavala Gap viewpoint',
      priceUnitKey: 'per night',
    },
    fr: {
      referencePoint: 'À 800 m du belvédère principal de la Faille de Tundavala',
      priceUnitKey: 'par nuit',
    },
  },
  'demo-5': {
    en: {
      referencePoint: 'Panoramic hillside overlooking Baía Azul cove',
      priceUnitKey: 'per person',
    },
    fr: {
      referencePoint: 'Versant panoramique surplombant la baie de Baía Azul',
      priceUnitKey: 'par personne',
    },
  },
  'demo-6': {
    en: {
      referencePoint: 'Beside Kulumbimbi Ruins & UNESCO Historic Center',
      priceUnitKey: 'per person',
    },
    fr: {
      referencePoint: 'Près des ruines de Kulumbimbi et du centre historique UNESCO',
      priceUnitKey: 'par personne',
    },
  },
};

export function getLocalizedSampleVerified(item: VerifiedEntity, lang: Language): VerifiedEntity {
  if (lang === 'pt') return item;
  const tr = SAMPLE_VERIFIED_TR[item.id]?.[lang];
  if (!tr) return item;
  return {
    ...item,
    referencePoint: tr.referencePoint,
    priceUnitKey: tr.priceUnitKey,
  };
}

const SAMPLE_PROVINCE_ENTITIES_TR: Record<
  string,
  {
    en: Partial<ProvinceEntity> & Record<string, unknown>;
    fr: Partial<ProvinceEntity> & Record<string, unknown>;
  }
> = {
  'h-namibe-1': {
    en: {
      referencePoint: 'Moçâmedes Waterfront Avenue, facing Pipas Bay',
      amenities: ['Pool', 'Ocean View', 'Wi-Fi', '24h Power Backup', 'Breakfast included'],
    },
    fr: {
      referencePoint: 'Avenue côtière de Moçâmedes, face à la Baie das Pipas',
      amenities: ['Piscine', 'Vue Mer', 'Wi-Fi', 'Groupe électrogène 24h', 'Petit-déjeuner inclus'],
    },
  },
  'house-namibe-1': {
    en: {
      referencePoint: 'Entrance of Curoca Canyons, km 18',
      houseType: 'Villa with Panoramic Desert Views',
    },
    fr: {
      referencePoint: 'Entrée des Gorges du Curoca, km 18',
      houseType: 'Villa avec Vue Panoramique sur le Désert',
    },
  },
  'guide-namibe-1': {
    en: {
      guideName: 'Mateus dos Santos (Senior Guide)',
      referencePoint: 'Namib Guides Association, 1º de Maio Square',
      languages: ['Portuguese', 'English', 'French', 'Herero'],
      coverageZones: ['Namib Desert', 'Arco', 'Tchitundo-Hulu Rock Art', 'Iona Park'],
      specialty: 'Archaeology, Ecotourism & Desert Geology',
    },
    fr: {
      guideName: 'Mateus dos Santos (Guide Senior)',
      referencePoint: 'Association des Guides du Namib, Place 1º de Maio',
      languages: ['Portugais', 'Anglais', 'Français', 'Herero'],
      coverageZones: ['Désert du Namib', 'Arco', 'Peintures Tchitundo-Hulu', 'Parc d’Iona'],
      specialty: 'Archéologie, Écotourisme & Géologie du Désert',
    },
  },
  'rest-namibe-1': {
    en: {
      referencePoint: 'Old Port of Moçâmedes, fishermen jetty',
      dishOfDayName: 'Fresh Namib Seafood Platter with Sweet Potato & Peri-Peri',
      cuisineType: 'Seafood & Traditional Coastal Cuisine',
    },
    fr: {
      referencePoint: 'Vieux Port de Moçâmedes, quai des pêcheurs',
      dishOfDayName: 'Plateau de Fruits de Mer Frais du Namib, Patate Douce & Piri-Piri',
      cuisineType: 'Fruits de Mer & Cuisine Côtière Traditionnelle',
    },
  },
  'trans-namibe-1': {
    en: {
      name: '4x4 Expedition Iona Dunes & Wild Coast',
      experienceTitle: '4x4 Expedition to Iona Dunes & Red Cliffs',
      driverOrLeaderName: 'Lead Guide Rui Cassoma',
      vehicleOrActivityType: 'Expedition-Equipped Toyota Land Cruiser 4x4',
      referencePoint: '4x4 Operations Base, National Road 100',
      duration: 'Full day (8am-6pm)',
      capacity: '4 passengers per vehicle',
    },
    fr: {
      name: 'Expédition 4x4 Dunes d’Iona & Côte Sauvage',
      experienceTitle: 'Expédition 4x4 vers les Dunes d’Iona et Falaises Rouges',
      driverOrLeaderName: 'Chef d’Expédition Rui Cassoma',
      vehicleOrActivityType: 'Toyota Land Cruiser 4x4 Préparé Expédition',
      referencePoint: 'Base Opérationnelle 4x4, Route Nationale 100',
      duration: 'Journée complète (8h-18h)',
      capacity: '4 passagers par véhicule',
    },
  },
  'guide-secondary-1': {
    en: {
      name: 'Helena Mukua (Southern Routes)',
      referencePoint: 'Serra da Leba - Moçâmedes Corridor',
      languages: ['Portuguese', 'English'],
      specialty: 'Combined Huíla–Namibe Circuits',
    },
    fr: {
      name: 'Helena Mukua (Circuits Sud)',
      referencePoint: 'Axe Routier Serra da Leba - Moçâmedes',
      languages: ['Portugais', 'Anglais'],
      specialty: 'Circuits Combinés Huíla–Namib',
    },
  },
  'saude-namibe-1': {
    en: {
      name: 'Atlântico Namibe Medical Clinic (Sample)',
      referencePoint: 'Avenida Eduardo Mondlane, 120m from Moçâmedes Hospital',
      openingHours: '24/7 Emergency · Outpatient 07:30 - 20:00',
      specialties: ['General Practice', 'Pediatrics', 'Cardiology', 'Diagnostics'],
    },
    fr: {
      name: 'Clinique Médicale Atlântico Namibe (Aperçu)',
      referencePoint: 'Avenue Eduardo Mondlane, à 120 m de l’Hôpital de Moçâmedes',
      openingHours: 'Urgences 24h/24 · Consultations 07h30 - 20h00',
      specialties: ['Médecine Générale', 'Pédiatrie', 'Cardiologie', 'Imagerie'],
    },
  },
  'combustivel-namibe-1': {
    en: {
      name: 'Atlântico Sul Fuel Station (Sample)',
      experienceTitle: '24h Refueling · Gasoline, Diesel & LPG',
      vehicleOrActivityType: 'Fuel Station / Refueling',
      referencePoint: 'National Road 100, North Entrance of Moçâmedes',
      openingHours: '24h',
      duration: '24h',
      capacity: '4 pumps',
    },
    fr: {
      name: 'Station-Service Atlântico Sul (Aperçu)',
      experienceTitle: 'Ravitaillement 24h · Essence, Gazole & GPL',
      vehicleOrActivityType: 'Station-Service / Carburant',
      referencePoint: 'Route Nationale 100, Entrée Nord de Moçâmedes',
      openingHours: '24h',
      duration: '24h',
      capacity: '4 pompes',
    },
  },
};

export function getLocalizedSampleProvinceEntity(
  entity: ProvinceEntity,
  lang: Language
): ProvinceEntity {
  if (lang === 'pt') return entity;
  const patch = SAMPLE_PROVINCE_ENTITIES_TR[entity.id]?.[lang];
  if (!patch) return entity;
  return { ...entity, ...patch } as ProvinceEntity;
}
