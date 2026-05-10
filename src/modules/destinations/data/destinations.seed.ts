import type { Destination } from "../models/destination.model";

export const destinations: Destination[] = [
    {
        id: "saint-antonien",
        slug: "saint-antonien",
        place: "Switzerland Alps",
        title: "SAINT",
        title2: "ANTONIEN",
        description:
            "Tucked away in the Switzerland Alps, Saint Antönien offers an idyllic retreat for those seeking tranquility and adventure alike. It's a hidden gem for backcountry skiing in winter and boasts lush trails for hiking and mountain biking during the warmer months.",
        imageUrl: "/destinations/saint-antonien.jpg",
        sortOrder: 1,
    },
    {
        id: "nagano-prefecture",
        slug: "nagano-prefecture",
        place: "Japan Alps",
        title: "NANGANO",
        title2: "PREFECTURE",
        description:
            "Nagano Prefecture, set within the majestic Japan Alps, is a cultural treasure trove with its historic shrines and temples, particularly the famous Zenkō-ji. The region is also a hotspot for skiing and snowboarding, offering some of the country's best powder.",
        imageUrl: "/destinations/nagano-prefecture.jpg",
        sortOrder: 2,
    },
    {
        id: "marrakech-merzouga",
        slug: "marrakech-merzouga",
        place: "Sahara Desert - Morocco",
        title: "MARRAKECH",
        title2: "MEROUGA",
        description:
            "The journey from the vibrant souks and palaces of Marrakech to the tranquil, starlit sands of Merzouga showcases the diverse splendor of Morocco. Camel treks and desert camps offer an unforgettable immersion into the nomadic way of life.",
        imageUrl: "/destinations/marrakech-merzouga.jpg",
        sortOrder: 3,
    },
    {
        id: "yosemite",
        slug: "yosemite",
        place: "Sierra Nevada - USA",
        title: "YOSEMITE",
        title2: "NATIONAL PARAK",
        description:
            "Yosemite National Park is a showcase of the American wilderness, revered for its towering granite monoliths, ancient giant sequoias, and thundering waterfalls. The park offers year-round recreational activities, from rock climbing to serene valley walks.",
        imageUrl: "/destinations/yosemite.jpg",
        sortOrder: 4,
    },
    {
        id: "los-lances-tarifa",
        slug: "los-lances-tarifa",
        place: "Tarifa - Spain",
        title: "LOS LANCES",
        title2: "BEACH",
        description:
            "Los Lances Beach in Tarifa is a coastal paradise known for its consistent winds, making it a world-renowned spot for kitesurfing and windsurfing. The beach's long, sandy shores provide ample space for relaxation and sunbathing, with a vibrant atmosphere of beach bars and cafes.",
        imageUrl: "/destinations/los-lances-tarifa.jpg",
        sortOrder: 5,
    },
    {
        id: "goreme-cappadocia",
        slug: "goreme-cappadocia",
        place: "Cappadocia - Turkey",
        title: "Göreme",
        title2: "Valley",
        description:
            "Göreme Valley in Cappadocia is a historical marvel set against a unique geological backdrop, where centuries of wind and water have sculpted the landscape into whimsical formations. The valley is also famous for its open-air museums, underground cities, and the enchanting experience of hot air ballooning.",
        imageUrl: "/destinations/goreme-cappadocia.jpg",
        sortOrder: 6,
    },
];
