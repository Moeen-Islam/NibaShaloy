const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const User = require('./models/User');
const Property = require('./models/Property');
const Invoice = require('./models/Invoice');
const Message = require('./models/Message');
const Negotiation = require('./models/Negotiation');
const { encryptPassword } = require('./utils/passwordCrypto');

dotenv.config();

const OWNERS_DATA = [
  {
    name: 'Tariqul Islam Chowdhury',
    email: 'tariqul.owner@gmail.com',
    phone: '+880 1711-234567',
    password: 'Tariqul@2026',
  },
  {
    name: 'Farhana Rahman',
    email: 'farhana.owner@gmail.com',
    phone: '+880 1819-876543',
    password: 'Farhana@2026',
  },
  {
    name: 'Kamrul Hasan Bhuiyan',
    email: 'kamrul.bhuiyan@gmail.com',
    phone: '+880 1715-445566',
    password: 'Kamrul@2026',
  },
  {
    name: 'Nusrat Jahan Mim',
    email: 'nusrat.mim@gmail.com',
    phone: '+880 1911-334455',
    password: 'Nusrat@2026',
  },
  {
    name: 'Mahmudul Haque Siddiqui',
    email: 'mahmudul.siddiqui@gmail.com',
    phone: '+880 1712-908070',
    password: 'Mahmud@2026',
  },
  {
    name: 'Shamima Akter Banu',
    email: 'shamima.akter@gmail.com',
    phone: '+880 1611-778899',
    password: 'Shamima@2026',
  },
  {
    name: 'Rafiqul Alam Sarkar',
    email: 'rafiqul.sarkar@gmail.com',
    phone: '+880 1718-654321',
    password: 'Rafiq@2026',
  },
  {
    name: 'Taslima Begum',
    email: 'taslima.begum@gmail.com',
    phone: '+880 1812-112233',
    password: 'Taslima@2026',
  },
];

const TENANTS_DATA = [
  {
    name: 'Nafis Ahmed',
    email: 'nafis.ahmed@gmail.com',
    phone: '+880 1912-345678',
    password: 'Nafis@2026',
  },
  {
    name: 'Sadia Karim',
    email: 'sadia.karim@gmail.com',
    phone: '+880 1614-998877',
    password: 'Sadia@2026',
  },
  {
    name: 'Mehedi Hasan Rony',
    email: 'mehedi.rony@gmail.com',
    phone: '+880 1722-556677',
    password: 'Mehedi@2026',
  },
  {
    name: 'Tanvir Hossain',
    email: 'tanvir.hossain@gmail.com',
    phone: '+880 1823-443322',
    password: 'Tanvir@2026',
  },
  {
    name: 'Sumaiya Tabassum',
    email: 'sumaiya.tabassum@gmail.com',
    phone: '+880 1924-667788',
    password: 'Sumaiya@2026',
  },
  {
    name: 'Rakibul Islam',
    email: 'rakibul.islam@gmail.com',
    phone: '+880 1733-221100',
    password: 'Rakib@2026',
  },
  {
    name: 'Fariha Sultana',
    email: 'fariha.sultana@gmail.com',
    phone: '+880 1625-889900',
    password: 'Fariha@2026',
  },
  {
    name: 'Asif Iqbal',
    email: 'asif.iqbal@gmail.com',
    phone: '+880 1744-123123',
    password: 'Asif@2026',
  },
  {
    name: 'Nabila Nawar',
    email: 'nabila.nawar@gmail.com',
    phone: '+880 1845-321321',
    password: 'Nabila@2026',
  },
  {
    name: 'Shakib Al Mamun',
    email: 'shakib.mamun@gmail.com',
    phone: '+880 1935-456456',
    password: 'Shakib@2026',
  },
  {
    name: 'Jannatul Ferdous',
    email: 'jannatul.ferdous@gmail.com',
    phone: '+880 1755-789789',
    password: 'Jannat@2026',
  },
  {
    name: 'Imran Khan Shuvo',
    email: 'imran.shuvo@gmail.com',
    phone: '+880 1636-654987',
    password: 'Imran@2026',
  },
];

const buildUserDoc = async (u, role) => {
  const salt = await bcrypt.genSalt(10);
  return {
    name: u.name,
    email: u.email.toLowerCase(),
    phone: u.phone,
    role,
    passwordHash: await bcrypt.hash(u.password, salt),
    encryptedPassword: encryptPassword(u.password),
    isVerified: true,
    verificationStatus: 'verified',
    govtDocType: 'National ID (NID)',
    verifiedAt: new Date(),
  };
};

const seed = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Property.deleteMany({}),
      Invoice.deleteMany({}),
      Message.deleteMany({}),
      Negotiation.deleteMany({}),
    ]);

    const adminSalt = await bcrypt.genSalt(10);
    await User.create({
      name: 'System Admin',
      email: 'admin@nibashaloy.com',
      phone: '+880 1700-000000',
      role: 'admin',
      passwordHash: await bcrypt.hash('password123', adminSalt),
      encryptedPassword: encryptPassword('password123'),
      isVerified: true,
      verificationStatus: 'verified',
      verifiedAt: new Date(),
    });

    const ownerDocs = await Promise.all(OWNERS_DATA.map((u) => buildUserDoc(u, 'landlord')));
    const tenantDocs = await Promise.all(TENANTS_DATA.map((u) => buildUserDoc(u, 'tenant')));

    const owners = await User.create(ownerDocs);
    const tenants = await User.create(tenantDocs);

    // 18 Authentic Flat Rent Posts across Bangladesh (2-3 flats from each of the 8 owners)
    const propertiesData = [
      // Owner 0: Tariqul Islam Chowdhury (3 flats)
      {
        landlordId: owners[0]._id,
        title: 'Sunlit 3-Bed Family Flat near Dhanmondi Lake',
        description:
          'Spacious 1,550 sq ft south-facing apartment on Road 7/A with full backup generator, 24/7 security guard, dedicated car parking, and modern kitchen cabinets. Ideal for families.',
        city: 'Dhaka',
        area: 'Dhanmondi',
        address: 'House 24, Road 7/A, Dhanmondi, Dhaka 1209',
        monthlyRent: 34000,
        bedrooms: 3,
        bathrooms: 3,
        amenities: ['Lift', 'Generator', 'Parking', '24/7 Security', 'Gas Line', 'Balcony'],
        images: [
          'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[0]._id,
        title: 'Modern 2-Bed Apartment in Shahjalal Upashahar, Sylhet',
        description:
          'Clean 1,150 sq ft 2-bedroom apartment in Block B, Shahjalal Upashahar. Peaceful neighborhood with wide roads, piped water, IPS connection, and rooftop access.',
        city: 'Sylhet',
        area: 'Shahjalal Upashahar',
        address: 'Road 12, Block B, Shahjalal Upashahar, Sylhet 3100',
        monthlyRent: 19500,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['24/7 Security', 'CCTV', 'Balcony', 'Rooftop Access', 'Wi-Fi Ready'],
        images: [
          'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[0]._id,
        title: 'Cozy 2-Bed Family Unit near Rajbari Sadar Hospital',
        description:
          'Well-maintained 2-bedroom 2nd floor flat near Rajbari Sadar Main Road. Quiet surroundings, spacious kitchen, deep tubewell water supply, and secure bike garage.',
        city: 'Rajbari',
        area: 'Rajbari Sadar',
        address: 'House 14, Sajjankanda Main Road, Rajbari 7700',
        monthlyRent: 10500,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['Parking', 'Balcony', '24/7 Security'],
        images: [
          'https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },

      // Owner 1: Farhana Rahman (3 flats)
      {
        landlordId: owners[1]._id,
        title: 'Hillview 3-Bed Executive Apartment in South Khulshi',
        description:
          'Peaceful residential flat in South Khulshi with green hilltop views, wide veranda, piped Karnaphuli water supply, and covered garage parking.',
        city: 'Chattogram',
        area: 'Khulshi',
        address: 'Lane 3, South Khulshi Residential Area, Chattogram 4225',
        monthlyRent: 28000,
        bedrooms: 3,
        bathrooms: 3,
        amenities: ['Lift', 'Generator', 'Parking', '24/7 Security', 'Balcony', 'Gas Line'],
        images: [
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
          'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[1]._id,
        title: '2-Bed Flat near Zindabazar & Amberkhana, Sylhet',
        description:
          'Centrally located 2-bedroom flat walking distance from Amberkhana Point. Bright living-dining space, Titas/Jalalabad gas line, and 24-hour caretaker.',
        city: 'Sylhet',
        area: 'Amberkhana',
        address: 'House 31, Dargah Gate Road, Amberkhana, Sylhet 3100',
        monthlyRent: 21000,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['Gas Line', '24/7 Security', 'Balcony', 'Wi-Fi Ready'],
        images: [
          'https://images.unsplash.com/photo-1560185127-6ed189bf02f4?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[1]._id,
        title: 'Sea-Breeze 3-Bed Flat in Kolatoli, Cox\'s Bazar',
        description:
          'Airy 3-bedroom apartment 5 minutes from Kolatoli Marine Drive. Suitable for NGO executives or families, equipped with lift, generator, and CCTV.',
        city: "Cox's Bazar",
        area: 'Kolatoli',
        address: 'Plot 22, Kolatoli Housing Road, Cox\'s Bazar 4700',
        monthlyRent: 24000,
        bedrooms: 3,
        bathrooms: 2,
        amenities: ['Lift', 'Generator', 'CCTV', 'Balcony', 'Parking'],
        images: [
          'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },

      // Owner 2: Kamrul Hasan Bhuiyan (2 flats)
      {
        landlordId: owners[2]._id,
        title: 'Luxury 3-Bed Flat in Uttara Sector 7',
        description:
          'Corner 1,680 sq ft apartment near Mascot Plaza & Metro Rail Uttara North station. Tiled floors, kitchen hood, dedicated parking, and full generator backup.',
        city: 'Dhaka',
        area: 'Uttara',
        address: 'House 18, Road 9, Sector 7, Uttara, Dhaka 1230',
        monthlyRent: 36000,
        bedrooms: 3,
        bathrooms: 3,
        amenities: ['Lift', 'Generator', 'Parking', '24/7 Security', 'Gas Line', 'CCTV'],
        images: [
          'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[2]._id,
        title: 'Spacious 3-Bed Residence in Kandirpar, Cumilla',
        description:
          'Newly painted 3-bedroom flat near Victoria College Road, Kandirpar. Separate electric sub-meter, piped gas, and friendly family building.',
        city: 'Cumilla',
        area: 'Kandirpar',
        address: 'House 47, Monohorpur Road, Kandirpar, Cumilla 3500',
        monthlyRent: 16500,
        bedrooms: 3,
        bathrooms: 2,
        amenities: ['Gas Line', 'Parking', 'Balcony', '24/7 Security'],
        images: [
          'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },

      // Owner 3: Nusrat Jahan Mim (2 flats)
      {
        landlordId: owners[3]._id,
        title: '2-Bed Bachelor / Couple Apartment in Bashundhara R/A',
        description:
          'Walking distance from NSU & IUB in Block D, Bashundhara R/A. Fitted with IPS connection, lift, CCTV surveillance, and high-speed fiber readiness.',
        city: 'Dhaka',
        area: 'Bashundhara R/A',
        address: 'Plot 142, Road 6, Block D, Bashundhara R/A, Dhaka 1229',
        monthlyRent: 22000,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['Lift', '24/7 Security', 'CCTV', 'Balcony', 'Wi-Fi Ready'],
        images: [
          'https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[3]._id,
        title: 'Quiet 2-Bed Flat in Padma Residential Area, Rajshahi',
        description:
          'Bright 2-bedroom apartment in Padma R/A, close to Rajshahi University & Padma riverbank. Clean staircase, parking space, and solar backup.',
        city: 'Rajshahi',
        area: 'Padma R/A',
        address: 'Road 4, House 19, Padma Residential Area, Rajshahi 6207',
        monthlyRent: 14000,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['Parking', 'Balcony', '24/7 Security', 'Wi-Fi Ready'],
        images: [
          'https://images.unsplash.com/photo-1502005229762-cf1b2da7c5d6?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },

      // Owner 4: Mahmudul Haque Siddiqui (2 flats)
      {
        landlordId: owners[4]._id,
        title: 'Serene 3-Bed Family Flat in Sonadanga R/A, Khulna',
        description:
          'Newly renovated 3-bedroom unit in Sonadanga Residential Area Phase 2, close to Shibbari More and Khulna Medical College.',
        city: 'Khulna',
        area: 'Sonadanga',
        address: 'Plot 58, Road 4, Sonadanga R/A Phase 2, Khulna 9100',
        monthlyRent: 16000,
        bedrooms: 3,
        bathrooms: 2,
        amenities: ['Parking', '24/7 Security', 'Balcony', 'CCTV'],
        images: [
          'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[4]._id,
        title: 'Affordable 2-Bed Flat near KUET / Boyra, Khulna',
        description:
          'Airy 2-bedroom apartment on Boyra College Road with separate electric meter, deep tubewell water supply, and secure motorbike parking.',
        city: 'Khulna',
        area: 'Boyra',
        address: 'House 19, Boyra College Road, Khulna 9000',
        monthlyRent: 12000,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['Parking', 'Balcony', 'Wi-Fi Ready'],
        images: [
          'https://images.unsplash.com/photo-1560448075-bb485b067938?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },

      // Owner 5: Shamima Akter Banu (2 flats)
      {
        landlordId: owners[5]._id,
        title: 'Premium 4-Bed Duplex-Style Flat in Banani DOHS View',
        description:
          '2,100 sq ft executive residence near Banani Road 11. Four bedrooms, servant room, 2 car parking slots, full generator backup, and rooftop garden.',
        city: 'Dhaka',
        area: 'Banani',
        address: 'House 67, Road 15, Banani, Dhaka 1213',
        monthlyRent: 48000,
        bedrooms: 4,
        bathrooms: 4,
        amenities: ['Lift', 'Generator', 'Parking', '24/7 Security', 'CCTV', 'Rooftop Access'],
        images: [
          'https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[5]._id,
        title: 'Clean 3-Bed Flat in Chashara, Narayanganj',
        description:
          '3-bedroom flat 3 minutes from Chashara Railway Station and Bangabandhu Road. Titas gas line, lift, and 24/7 security guard.',
        city: 'Narayanganj',
        area: 'Chashara',
        address: 'House 28, Jamtola Road, Chashara, Narayanganj 1400',
        monthlyRent: 18500,
        bedrooms: 3,
        bathrooms: 2,
        amenities: ['Lift', 'Gas Line', '24/7 Security', 'Balcony'],
        images: [
          'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },

      // Owner 6: Rafiqul Alam Sarkar (2 flats)
      {
        landlordId: owners[6]._id,
        title: '2-Bed Bright Apartment in Joydebpur, Gazipur',
        description:
          'Well-connected 2-bedroom flat in Chandona Chowrasta / Joydebpur area, suitable for corporate employees and small families.',
        city: 'Gazipur',
        area: 'Joydebpur',
        address: 'House 9, Station Road, Joydebpur, Gazipur 1700',
        monthlyRent: 14500,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['Parking', '24/7 Security', 'Gas Line', 'Balcony'],
        images: [
          'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[6]._id,
        title: '3-Bed Family Flat near Satmatha, Bogura',
        description:
          'Spacious 1,400 sq ft flat in Jaleshwaritola, Bogura. Quiet residential lane with modern fittings, garage parking, and rooftop access.',
        city: 'Bogura',
        area: 'Jaleshwaritola',
        address: 'House 42, Romena Afaz Road, Jaleshwaritola, Bogura 5800',
        monthlyRent: 15000,
        bedrooms: 3,
        bathrooms: 2,
        amenities: ['Parking', 'Balcony', 'Rooftop Access', '24/7 Security'],
        images: [
          'https://images.unsplash.com/photo-1574362848149-11496d93a7c7?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },

      // Owner 7: Taslima Begum (2 flats)
      {
        landlordId: owners[7]._id,
        title: '2-Bed Student & Family Flat near SUST, Sylhet',
        description:
          'Newly built 2-bedroom flat in Akhalia / Modina Market area, just 5 minutes from Shahjalal University of Science & Technology (SUST).',
        city: 'Sylhet',
        area: 'Modina Market',
        address: 'House 15, Pathantula Road, Modina Market, Sylhet 3100',
        monthlyRent: 16500,
        bedrooms: 2,
        bathrooms: 2,
        amenities: ['Wi-Fi Ready', 'CCTV', 'Balcony', '24/7 Security'],
        images: [
          'https://images.unsplash.com/photo-1560185007-cde436f6a4d0?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
      {
        landlordId: owners[7]._id,
        title: 'Peaceful 3-Bed Flat in Chourasta / Charpara, Mymensingh',
        description:
          'Convenient 3-bedroom apartment near Mymensingh Medical College & Charpara More. Clean tiles, wide veranda, and 24-hour water supply.',
        city: 'Mymensingh',
        area: 'Charpara',
        address: 'House 33, Maskanda Road, Charpara, Mymensingh 2200',
        monthlyRent: 15500,
        bedrooms: 3,
        bathrooms: 2,
        amenities: ['Gas Line', 'Balcony', '24/7 Security', 'Parking'],
        images: [
          'https://images.unsplash.com/photo-1560448205-4d9b3e6bb6db?auto=format&fit=crop&w=1000&q=80',
        ],
        status: 'available',
      },
    ];

    const createdProperties = await Property.create(propertiesData);

    console.log('====================================================');
    console.log('Seed completed successfully!');
    console.log(`Admin:      1  (admin@nibashaloy.com / password123)`);
    console.log(`Owners:     ${owners.length}`);
    console.log(`Tenants:    ${tenants.length}`);
    console.log(`Total Users:${owners.length + tenants.length} (plus 1 Admin)`);
    console.log(`Flats:      ${createdProperties.length} authentic listings across Bangladesh`);
    console.log('====================================================');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

seed();
