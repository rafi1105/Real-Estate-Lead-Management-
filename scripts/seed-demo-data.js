/* eslint-disable @typescript-eslint/no-require-imports */

const fs = require("fs");
const path = require("path");

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const content = fs.readFileSync(filePath, "utf8");
  const lines = content.split(/\r?\n/);
  const values = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separator = trimmed.indexOf("=");
    if (separator <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    values[key] = value;
  }

  return values;
}

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function parseExtraPropertiesCount() {
  const argument = process.argv.find((item) => item.startsWith("--extraProperties="));
  if (!argument) {
    return 0;
  }

  const [, rawValue = "0"] = argument.split("=");
  const parsed = Number(rawValue);

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.max(0, Math.min(50, Math.floor(parsed)));
}

function toTitleCase(value) {
  if (!value) {
    return "Property";
  }

  return `${value[0].toUpperCase()}${value.slice(1)}`;
}

function buildConversationId(userAId, userBId) {
  return [String(userAId).toLowerCase(), String(userBId).toLowerCase()].sort().join(":");
}

function buildExtraPropertySeed(count, ownerId, agentId) {
  const cityConfigs = [
    {
      city: "Dhaka",
      state: "Dhaka",
      country: "Bangladesh",
      postalCode: "1212",
      neighborhoods: ["Mirpur", "Bashundhara", "Dhanmondi", "Mohakhali"],
      coordinates: [90.4125, 23.8103],
    },
    {
      city: "Chattogram",
      state: "Chattogram",
      country: "Bangladesh",
      postalCode: "4000",
      neighborhoods: ["Nasirabad", "Khulshi", "GEC", "Pahartali"],
      coordinates: [91.7832, 22.3569],
    },
    {
      city: "Sylhet",
      state: "Sylhet",
      country: "Bangladesh",
      postalCode: "3100",
      neighborhoods: ["Amberkhana", "Zindabazar", "Subhanighat", "Shahjalal"],
      coordinates: [91.8687, 24.8949],
    },
    {
      city: "Khulna",
      state: "Khulna",
      country: "Bangladesh",
      postalCode: "9000",
      neighborhoods: ["Sonadanga", "Khalishpur", "Daulatpur", "Boyra"],
      coordinates: [89.5583, 22.8456],
    },
    {
      city: "Rajshahi",
      state: "Rajshahi",
      country: "Bangladesh",
      postalCode: "6000",
      neighborhoods: ["Boalia", "Motihar", "Laxmipur", "Kazla"],
      coordinates: [88.6042, 24.3745],
    },
  ];

  const propertyTypes = ["apartment", "villa", "house", "office", "shop", "land", "warehouse"];
  const purposes = ["buy", "rent", "buy", "rent", "sell"];
  const amenityGroups = [
    ["Security", "Parking", "Generator"],
    ["Lift", "Gym", "CCTV"],
    ["Road access", "Utility line", "Fire safety"],
    ["Reception", "Backup power", "High-speed internet"],
  ];

  const generated = [];

  for (let index = 1; index <= count; index += 1) {
    const cityConfig = cityConfigs[(index - 1) % cityConfigs.length];
    const propertyType = propertyTypes[(index - 1) % propertyTypes.length];
    const purpose = purposes[(index - 1) % purposes.length];
    const neighborhood = cityConfig.neighborhoods[(index - 1) % cityConfig.neighborhoods.length];

    const isResidential = ["apartment", "villa", "house"].includes(propertyType);
    const bedrooms = isResidential ? 1 + (index % 5) : 0;
    const bathrooms = isResidential ? Math.max(1, bedrooms - 1 + (index % 2)) : 1 + (index % 2);

    const areaSqft = propertyType === "land" ? 1700 + index * 45 : 900 + index * 38;
    const price = purpose === "rent" ? 950 + index * 40 : 90000 + index * 3500;

    const longitude = Number((cityConfig.coordinates[0] + (index % 6) * 0.0025).toFixed(6));
    const latitude = Number((cityConfig.coordinates[1] + (index % 5) * 0.0018).toFixed(6));

    const listingNumber = String(100 + index).padStart(3, "0");
    const readableIndex = String(index).padStart(2, "0");
    const title = `Demo ${toTitleCase(propertyType)} ${readableIndex} in ${neighborhood}`;
    const slugCity = cityConfig.city.toLowerCase();
    const seoSlug = `demo-${propertyType}-${readableIndex}-${slugCity}`;

    generated.push({
      title,
      propertyType,
      purpose,
      price,
      ownerId,
      agentId,
      address: {
        line1: `House ${10 + index}, Block ${(index % 4) + 1}`,
        city: cityConfig.city,
        state: cityConfig.state,
        country: cityConfig.country,
        postalCode: cityConfig.postalCode,
        neighborhood,
        landmark: `Near ${neighborhood} Main Road`,
      },
      coordinates: [longitude, latitude],
      areaSqft,
      bedrooms,
      bathrooms,
      amenities: amenityGroups[(index - 1) % amenityGroups.length],
      media: [
        {
          url: `https://picsum.photos/seed/businesscore-${index}/1200/800`,
          kind: "image",
          alt: `${toTitleCase(propertyType)} sample ${readableIndex}`,
        },
      ],
      verified: index % 2 === 0,
      freshnessScore: 62 + (index % 30),
      listingCode: `LST-SEED-${listingNumber}`,
      seoSlug,
      viewCount: 20 + index * 4,
      saveCount: 5 + index,
      inquiryCount: 2 + Math.floor(index / 2),
    });
  }

  return generated;
}

async function upsertUser(usersCol, profilesCol, input) {
  const now = new Date();

  await usersCol.updateOne(
    { email: input.email },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        email: input.email,
        phone: input.phone,
        passwordHash: input.passwordHash,
        role: input.role,
        status: "active",
        lastLoginAt: now,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const user = await usersCol.findOne({ email: input.email }, { projection: { _id: 1 } });
  if (!user) {
    throw new Error(`Unable to upsert user ${input.email}`);
  }

  await profilesCol.updateOne(
    { userId: user._id },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        userId: user._id,
        fullName: input.fullName,
        avatar: input.avatar || "",
        languages: input.languages || ["English"],
        preferredLocations: input.preferredLocations || [],
        budgetRange: input.budgetRange,
        verificationStatus: input.verificationStatus || "verified",
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  return user._id;
}

async function upsertProperty(propertiesCol, input) {
  const now = new Date();

  await propertiesCol.updateOne(
    { title: input.title, "address.city": input.address.city },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        ownerId: input.ownerId,
        agentId: input.agentId,
        title: input.title,
        propertyType: input.propertyType,
        purpose: input.purpose,
        price: input.price,
        currency: input.currency || "USD",
        address: input.address,
        geo: {
          type: "Point",
          coordinates: input.coordinates,
        },
        areaSqft: input.areaSqft,
        bedrooms: input.bedrooms,
        bathrooms: input.bathrooms,
        amenities: input.amenities,
        legalInfo: input.legalInfo || {
          ownershipStatus: "clear",
          documentStatus: "verified",
          notes: "Seeded record for demo testing.",
        },
        media: input.media,
        status: "active",
        verified: input.verified,
        publishedAt: now,
        freshnessScore: input.freshnessScore,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const property = await propertiesCol.findOne(
    { title: input.title, "address.city": input.address.city },
    { projection: { _id: 1 } },
  );

  if (!property) {
    throw new Error(`Unable to upsert property ${input.title}`);
  }

  return property._id;
}

async function upsertListing(listingsCol, input) {
  const now = new Date();

  await listingsCol.updateOne(
    { listingCode: input.listingCode },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        propertyId: input.propertyId,
        listingCode: input.listingCode,
        seoSlug: input.seoSlug,
        listingStatus: "published",
        viewCount: input.viewCount,
        saveCount: input.saveCount,
        inquiryCount: input.inquiryCount,
        updatedAt: now,
      },
    },
    { upsert: true },
  );
}

async function upsertLead(leadsCol, input) {
  const now = new Date();

  await leadsCol.updateOne(
    { "contact.email": input.contact.email, propertyId: input.propertyId },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        contact: input.contact,
        source: input.source,
        customerId: input.customerId,
        assignedAgentId: input.assignedAgentId,
        interestType: input.interestType,
        propertyId: input.propertyId,
        preferredLocation: input.preferredLocation,
        budgetRange: input.budgetRange,
        score: input.score,
        stage: input.stage,
        lastContactAt: input.lastContactAt,
        nextFollowUpAt: input.nextFollowUpAt,
        notes: input.notes,
        tags: input.tags,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const lead = await leadsCol.findOne(
    { "contact.email": input.contact.email, propertyId: input.propertyId },
    { projection: { _id: 1 } },
  );

  if (!lead) {
    throw new Error(`Unable to upsert lead ${input.contact.email}`);
  }

  return lead._id;
}

async function upsertTour(toursCol, input) {
  const now = new Date();

  await toursCol.updateOne(
    { leadId: input.leadId, propertyId: input.propertyId, status: input.status },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        leadId: input.leadId,
        propertyId: input.propertyId,
        agentId: input.agentId,
        requestedSlots: input.requestedSlots,
        confirmedSlot: input.confirmedSlot,
        status: input.status,
        feedback: input.feedback,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const tour = await toursCol.findOne(
    { leadId: input.leadId, propertyId: input.propertyId, status: input.status },
    { projection: { _id: 1 } },
  );

  if (!tour) {
    throw new Error(`Unable to upsert tour for lead ${input.leadId}`);
  }

  return tour._id;
}

async function upsertOffer(offersCol, input) {
  const now = new Date();

  await offersCol.updateOne(
    {
      propertyId: input.propertyId,
      buyerId: input.buyerId,
      sellerId: input.sellerId,
      status: input.status,
    },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        propertyId: input.propertyId,
        buyerId: input.buyerId,
        sellerId: input.sellerId,
        agentId: input.agentId,
        offeredPrice: input.offeredPrice,
        currency: input.currency || "USD",
        contingencies: input.contingencies,
        status: input.status,
        timeline: input.timeline,
        documents: input.documents || [],
        negotiationHistory: input.negotiationHistory,
        expiresAt: input.expiresAt,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const offer = await offersCol.findOne(
    {
      propertyId: input.propertyId,
      buyerId: input.buyerId,
      sellerId: input.sellerId,
      status: input.status,
    },
    { projection: { _id: 1 } },
  );

  if (!offer) {
    throw new Error("Unable to upsert offer");
  }

  return offer._id;
}

async function upsertTransaction(transactionsCol, input) {
  const now = new Date();

  await transactionsCol.updateOne(
    { offerId: input.offerId },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        offerId: input.offerId,
        agreementStatus: input.agreementStatus,
        paymentMilestones: input.paymentMilestones,
        dueDiligence: input.dueDiligence,
        closingDate: input.closingDate,
        finalAmount: input.finalAmount,
        currency: input.currency || "USD",
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const transaction = await transactionsCol.findOne(
    { offerId: input.offerId },
    { projection: { _id: 1 } },
  );

  if (!transaction) {
    throw new Error("Unable to upsert transaction");
  }

  return transaction._id;
}

async function upsertMessage(messagesCol, input) {
  const now = new Date();

  await messagesCol.updateOne(
    {
      conversationId: input.conversationId,
      senderId: input.senderId,
      receiverId: input.receiverId,
      body: input.body,
    },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        conversationId: input.conversationId,
        senderId: input.senderId,
        receiverId: input.receiverId,
        type: input.type || "text",
        body: input.body,
        attachments: input.attachments || [],
        sentAt: input.sentAt || now,
        readAt: input.readAt || undefined,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const message = await messagesCol.findOne(
    {
      conversationId: input.conversationId,
      senderId: input.senderId,
      receiverId: input.receiverId,
      body: input.body,
    },
    { projection: { _id: 1 } },
  );

  if (!message) {
    throw new Error("Unable to upsert message");
  }

  return message._id;
}

async function upsertNotification(notificationsCol, input) {
  const now = new Date();

  await notificationsCol.updateOne(
    {
      userId: input.userId,
      title: input.title,
      channel: input.channel || "inApp",
    },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        userId: input.userId,
        channel: input.channel || "inApp",
        title: input.title,
        payload: input.payload || {},
        read: Boolean(input.read),
        readAt: input.readAt || undefined,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const notification = await notificationsCol.findOne(
    {
      userId: input.userId,
      title: input.title,
      channel: input.channel || "inApp",
    },
    { projection: { _id: 1 } },
  );

  if (!notification) {
    throw new Error("Unable to upsert notification");
  }

  return notification._id;
}

async function upsertCommission(commissionsCol, input) {
  const now = new Date();

  await commissionsCol.updateOne(
    { transactionId: input.transactionId },
    {
      $setOnInsert: { createdAt: now },
      $set: {
        transactionId: input.transactionId,
        agentId: input.agentId,
        brokerId: input.brokerId,
        rate: input.rate,
        grossCommission: input.grossCommission,
        payoutStatus: input.payoutStatus || "pending",
        payoutDate: input.payoutDate || undefined,
        notes: input.notes || undefined,
        updatedAt: now,
      },
    },
    { upsert: true },
  );

  const commission = await commissionsCol.findOne(
    { transactionId: input.transactionId },
    { projection: { _id: 1 } },
  );

  if (!commission) {
    throw new Error("Unable to upsert commission");
  }

  return commission._id;
}

async function upsertAuditLog(auditLogsCol, input) {
  await auditLogsCol.updateOne(
    {
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
    },
    {
      $set: {
        actorId: input.actorId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        before: input.before,
        after: input.after,
        ip: input.ip,
        userAgent: input.userAgent,
        metadata: input.metadata || {},
        timestamp: input.timestamp || new Date(),
      },
    },
    { upsert: true },
  );
}

async function main() {
  const envPath = path.join(process.cwd(), ".env.local");
  const envValues = loadEnvFile(envPath);

  const mongoUri = process.env.MONGODB_URI || envValues.MONGODB_URI;
  const dbName = process.env.MONGODB_DB || envValues.MONGODB_DB || "advanced_real_estate";

  if (!mongoUri) {
    throw new Error("MONGODB_URI is missing. Add it to .env.local or environment variables.");
  }

  await mongoose.connect(mongoUri, {
    dbName,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 30000,
  });

  const db = mongoose.connection.db;

  const usersCol = db.collection("users");
  const profilesCol = db.collection("profiles");
  const propertiesCol = db.collection("properties");
  const listingsCol = db.collection("listings");
  const leadsCol = db.collection("leads");
  const toursCol = db.collection("tours");
  const offersCol = db.collection("offers");
  const transactionsCol = db.collection("transactions");
  const messagesCol = db.collection("messages");
  const notificationsCol = db.collection("notifications");
  const commissionsCol = db.collection("commissions");
  const auditLogsCol = db.collection("auditlogs");

  const extraPropertiesCount = parseExtraPropertiesCount();

  const demoPassword = "DemoPass@123";
  const passwordHash = await bcrypt.hash(demoPassword, 12);

  const sellerId = await upsertUser(usersCol, profilesCol, {
    email: "seller.demo@businesscore.dev",
    phone: "+8801700000001",
    fullName: "Rafi Seller",
    role: "customer",
    passwordHash,
    preferredLocations: ["Gulshan", "Banani"],
    budgetRange: { min: 100000, max: 350000, currency: "USD" },
  });

  const buyerId = await upsertUser(usersCol, profilesCol, {
    email: "buyer.demo@businesscore.dev",
    phone: "+8801700000002",
    fullName: "Amina Buyer",
    role: "customer",
    passwordHash,
    preferredLocations: ["Dhanmondi", "Gulshan"],
    budgetRange: { min: 90000, max: 320000, currency: "USD" },
  });

  const agentId = await upsertUser(usersCol, profilesCol, {
    email: "agent.demo@businesscore.dev",
    phone: "+8801700000003",
    fullName: "Nabil Agent",
    role: "agent",
    passwordHash,
    preferredLocations: ["Gulshan", "Uttara", "Banani"],
    budgetRange: { min: 60000, max: 500000, currency: "USD" },
  });

  const brokerAdminId = await upsertUser(usersCol, profilesCol, {
    email: "broker.demo@businesscore.dev",
    phone: "+8801700000004",
    fullName: "Sadia Broker Admin",
    role: "brokerAdmin",
    passwordHash,
    preferredLocations: ["Dhaka", "Chattogram"],
    budgetRange: { min: 100000, max: 800000, currency: "USD" },
  });

  const superAdminId = await upsertUser(usersCol, profilesCol, {
    email: "superadmin.demo@businesscore.dev",
    phone: "+8801700000005",
    fullName: "Imran Super Admin",
    role: "superAdmin",
    passwordHash,
    preferredLocations: ["All"],
    budgetRange: { min: 0, max: 1000000, currency: "USD" },
  });

  const propertySeed = [
    {
      title: "Skyline Apartment in Gulshan",
      propertyType: "apartment",
      purpose: "buy",
      price: 285000,
      ownerId: sellerId,
      agentId,
      address: {
        line1: "Road 54, House 12A",
        city: "Dhaka",
        state: "Dhaka",
        country: "Bangladesh",
        postalCode: "1212",
        neighborhood: "Gulshan 2",
        landmark: "Near Gulshan Lake Park",
      },
      coordinates: [90.4152, 23.7925],
      areaSqft: 1780,
      bedrooms: 3,
      bathrooms: 3,
      amenities: ["Lift", "Gym", "Security", "Parking", "Generator"],
      media: [
        {
          url: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80",
          kind: "image",
          alt: "Modern apartment living room",
        },
      ],
      verified: true,
      freshnessScore: 94,
      listingCode: "LST-SEED-001",
      seoSlug: "skyline-apartment-gulshan",
      viewCount: 124,
      saveCount: 38,
      inquiryCount: 17,
    },
    {
      title: "Family Villa in Uttara Sector 7",
      propertyType: "villa",
      purpose: "buy",
      price: 430000,
      ownerId: sellerId,
      agentId,
      address: {
        line1: "Sector 7, Road 4",
        city: "Dhaka",
        state: "Dhaka",
        country: "Bangladesh",
        postalCode: "1230",
        neighborhood: "Uttara",
        landmark: "Near Sector 7 Park",
      },
      coordinates: [90.4004, 23.8759],
      areaSqft: 3200,
      bedrooms: 5,
      bathrooms: 4,
      amenities: ["Garden", "Garage", "Security", "Solar"],
      media: [
        {
          url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
          kind: "image",
          alt: "Luxury villa exterior",
        },
      ],
      verified: true,
      freshnessScore: 89,
      listingCode: "LST-SEED-002",
      seoSlug: "family-villa-uttara-sector-7",
      viewCount: 92,
      saveCount: 24,
      inquiryCount: 11,
    },
    {
      title: "Corporate Office Floor in Motijheel",
      propertyType: "office",
      purpose: "rent",
      price: 4200,
      ownerId: sellerId,
      agentId,
      address: {
        line1: "Plot 19, Commercial Area",
        city: "Dhaka",
        state: "Dhaka",
        country: "Bangladesh",
        postalCode: "1000",
        neighborhood: "Motijheel",
        landmark: "Near Sonargaon Road",
      },
      coordinates: [90.4157, 23.7329],
      areaSqft: 5400,
      bedrooms: 0,
      bathrooms: 4,
      amenities: ["Lift", "Central AC", "Backup Power", "Reception"],
      media: [
        {
          url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
          kind: "image",
          alt: "Open office floor",
        },
      ],
      verified: false,
      freshnessScore: 76,
      listingCode: "LST-SEED-003",
      seoSlug: "corporate-office-floor-motijheel",
      viewCount: 67,
      saveCount: 16,
      inquiryCount: 9,
    },
    {
      title: "Retail Shopfront in Banani",
      propertyType: "shop",
      purpose: "rent",
      price: 1850,
      ownerId: sellerId,
      agentId,
      address: {
        line1: "Road 11, Shop 3",
        city: "Dhaka",
        state: "Dhaka",
        country: "Bangladesh",
        postalCode: "1213",
        neighborhood: "Banani",
        landmark: "Banani Club",
      },
      coordinates: [90.4067, 23.7936],
      areaSqft: 920,
      bedrooms: 0,
      bathrooms: 1,
      amenities: ["Main road exposure", "Security", "Signage space"],
      media: [
        {
          url: "https://images.unsplash.com/photo-1555529902-5261145633bf?auto=format&fit=crop&w=1200&q=80",
          kind: "image",
          alt: "Retail storefront",
        },
      ],
      verified: true,
      freshnessScore: 82,
      listingCode: "LST-SEED-004",
      seoSlug: "retail-shopfront-banani",
      viewCount: 81,
      saveCount: 19,
      inquiryCount: 10,
    },
    {
      title: "Residential Plot in Chattogram Hillview",
      propertyType: "land",
      purpose: "sell",
      price: 150000,
      ownerId: sellerId,
      agentId,
      address: {
        line1: "Block C, Plot 22",
        city: "Chattogram",
        state: "Chattogram",
        country: "Bangladesh",
        postalCode: "4000",
        neighborhood: "Hillview",
        landmark: "Near Circuit House",
      },
      coordinates: [91.8317, 22.3569],
      areaSqft: 4300,
      bedrooms: 0,
      bathrooms: 0,
      amenities: ["Road access", "Utility line nearby"],
      media: [
        {
          url: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80",
          kind: "image",
          alt: "Open land plot",
        },
      ],
      verified: false,
      freshnessScore: 68,
      listingCode: "LST-SEED-005",
      seoSlug: "residential-plot-chattogram-hillview",
      viewCount: 45,
      saveCount: 9,
      inquiryCount: 4,
    },
  ];

  const generatedPropertySeed = buildExtraPropertySeed(extraPropertiesCount, sellerId, agentId);
  const combinedPropertySeed = [...propertySeed, ...generatedPropertySeed];

  const propertyIds = {};

  for (const record of combinedPropertySeed) {
    const propertyId = await upsertProperty(propertiesCol, record);
    propertyIds[record.seoSlug] = propertyId;

    await upsertListing(listingsCol, {
      propertyId,
      listingCode: record.listingCode,
      seoSlug: record.seoSlug,
      viewCount: record.viewCount,
      saveCount: record.saveCount,
      inquiryCount: record.inquiryCount,
    });
  }

  const leadSeed = [
    {
      contact: {
        fullName: "Aisha Rahman",
        email: "lead.aisha@businesscore.dev",
        phone: "+8801800000101",
      },
      source: "website",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "buy",
      propertyId: propertyIds["skyline-apartment-gulshan"],
      preferredLocation: "Gulshan",
      budgetRange: { min: 220000, max: 300000, currency: "USD" },
      score: 76,
      stage: "new",
      lastContactAt: hoursAgo(12),
      nextFollowUpAt: daysFromNow(1),
      notes: "Requested brochure and payment plan.",
      tags: ["hot", "first_time_buyer"],
    },
    {
      contact: {
        fullName: "Tanvir Hossain",
        email: "lead.tanvir@businesscore.dev",
        phone: "+8801800000102",
      },
      source: "ads",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "rent",
      propertyId: propertyIds["corporate-office-floor-motijheel"],
      preferredLocation: "Motijheel",
      budgetRange: { min: 3000, max: 5000, currency: "USD" },
      score: 63,
      stage: "contacted",
      lastContactAt: hoursAgo(20),
      nextFollowUpAt: daysFromNow(2),
      notes: "Needs move-in before next quarter.",
      tags: ["commercial"],
    },
    {
      contact: {
        fullName: "Maria Akter",
        email: "lead.maria@businesscore.dev",
        phone: "+8801800000103",
      },
      source: "referral",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "buy",
      propertyId: propertyIds["family-villa-uttara-sector-7"],
      preferredLocation: "Uttara",
      budgetRange: { min: 380000, max: 460000, currency: "USD" },
      score: 81,
      stage: "qualified",
      lastContactAt: hoursAgo(30),
      nextFollowUpAt: daysFromNow(3),
      notes: "Qualified buyer with bank pre-approval.",
      tags: ["finance_preapproved"],
    },
    {
      contact: {
        fullName: "Farhan Islam",
        email: "lead.farhan@businesscore.dev",
        phone: "+8801800000104",
      },
      source: "website",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "rent",
      propertyId: propertyIds["retail-shopfront-banani"],
      preferredLocation: "Banani",
      budgetRange: { min: 1200, max: 2200, currency: "USD" },
      score: 70,
      stage: "tourPlanned",
      lastContactAt: hoursAgo(8),
      nextFollowUpAt: daysFromNow(1),
      notes: "Wants weekend tour slots.",
      tags: ["retail", "weekend_tour"],
    },
    {
      contact: {
        fullName: "Nabila Khandakar",
        email: "lead.nabila@businesscore.dev",
        phone: "+8801800000105",
      },
      source: "manual",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "buy",
      propertyId: propertyIds["skyline-apartment-gulshan"],
      preferredLocation: "Gulshan",
      budgetRange: { min: 250000, max: 320000, currency: "USD" },
      score: 88,
      stage: "offerSent",
      lastContactAt: hoursAgo(5),
      nextFollowUpAt: daysFromNow(1),
      notes: "Submitted first offer.",
      tags: ["offer_submitted"],
    },
    {
      contact: {
        fullName: "Rubel Ahmed",
        email: "lead.rubel@businesscore.dev",
        phone: "+8801800000106",
      },
      source: "referral",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "buy",
      propertyId: propertyIds["family-villa-uttara-sector-7"],
      preferredLocation: "Uttara",
      budgetRange: { min: 390000, max: 450000, currency: "USD" },
      score: 84,
      stage: "negotiation",
      lastContactAt: hoursAgo(3),
      nextFollowUpAt: daysFromNow(2),
      notes: "Counter-offer under review.",
      tags: ["negotiation"],
    },
    {
      contact: {
        fullName: "Shamim Hasan",
        email: "lead.shamim@businesscore.dev",
        phone: "+8801800000107",
      },
      source: "ads",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "buy",
      propertyId: propertyIds["skyline-apartment-gulshan"],
      preferredLocation: "Gulshan",
      budgetRange: { min: 260000, max: 295000, currency: "USD" },
      score: 92,
      stage: "closedWon",
      lastContactAt: hoursAgo(1),
      nextFollowUpAt: daysFromNow(5),
      notes: "Deal closed successfully.",
      tags: ["won"],
    },
    {
      contact: {
        fullName: "Jui Sultana",
        email: "lead.jui@businesscore.dev",
        phone: "+8801800000108",
      },
      source: "website",
      customerId: buyerId,
      assignedAgentId: agentId,
      interestType: "sell",
      propertyId: propertyIds["residential-plot-chattogram-hillview"],
      preferredLocation: "Chattogram",
      budgetRange: { min: 140000, max: 170000, currency: "USD" },
      score: 41,
      stage: "closedLost",
      lastContactAt: hoursAgo(36),
      nextFollowUpAt: daysFromNow(7),
      notes: "Lead dropped due to timeline mismatch.",
      tags: ["lost"],
    },
  ];

  const leadIds = {};

  for (const lead of leadSeed) {
    const leadId = await upsertLead(leadsCol, lead);
    leadIds[lead.contact.email] = leadId;
  }

  const tourSeed = [
    {
      leadId: leadIds["lead.farhan@businesscore.dev"],
      propertyId: propertyIds["retail-shopfront-banani"],
      agentId,
      requestedSlots: [daysFromNow(1), daysFromNow(2)],
      confirmedSlot: null,
      status: "requested",
      feedback: "Customer prefers afternoon slot.",
    },
    {
      leadId: leadIds["lead.nabila@businesscore.dev"],
      propertyId: propertyIds["skyline-apartment-gulshan"],
      agentId,
      requestedSlots: [daysFromNow(1), daysFromNow(3)],
      confirmedSlot: daysFromNow(1),
      status: "confirmed",
      feedback: "Tour confirmed for tomorrow.",
    },
    {
      leadId: leadIds["lead.shamim@businesscore.dev"],
      propertyId: propertyIds["skyline-apartment-gulshan"],
      agentId,
      requestedSlots: [daysFromNow(-3), daysFromNow(-2)],
      confirmedSlot: daysFromNow(-2),
      status: "completed",
      feedback: "Tour completed, customer liked unit and proceeded.",
    },
  ];

  const tourIds = [];
  for (const tour of tourSeed) {
    const tourId = await upsertTour(toursCol, tour);
    tourIds.push(tourId);
  }

  const offerSeed = [
    {
      propertyId: propertyIds["skyline-apartment-gulshan"],
      buyerId,
      sellerId,
      agentId,
      offeredPrice: 272000,
      status: "submitted",
      contingencies: ["Bank valuation", "Legal check"],
      timeline: [
        {
          action: "submitted",
          at: hoursAgo(10),
          actorId: buyerId,
          note: "Initial offer submitted.",
        },
      ],
      negotiationHistory: [
        {
          actorId: buyerId,
          price: 272000,
          message: "Initial proposal",
          at: hoursAgo(10),
        },
      ],
      expiresAt: daysFromNow(7),
    },
    {
      propertyId: propertyIds["family-villa-uttara-sector-7"],
      buyerId,
      sellerId,
      agentId,
      offeredPrice: 410000,
      status: "countered",
      contingencies: ["Mortgage approval"],
      timeline: [
        {
          action: "submitted",
          at: hoursAgo(20),
          actorId: buyerId,
          note: "Initial villa offer.",
        },
        {
          action: "countered",
          at: hoursAgo(8),
          actorId: sellerId,
          note: "Seller counter at 425000.",
        },
      ],
      negotiationHistory: [
        {
          actorId: buyerId,
          price: 410000,
          message: "Initial offer",
          at: hoursAgo(20),
        },
        {
          actorId: sellerId,
          price: 425000,
          message: "Counter from seller",
          at: hoursAgo(8),
        },
      ],
      expiresAt: daysFromNow(5),
    },
    {
      propertyId: propertyIds["retail-shopfront-banani"],
      buyerId,
      sellerId,
      agentId,
      offeredPrice: 1800,
      status: "accepted",
      contingencies: ["6-month lease commitment"],
      timeline: [
        {
          action: "submitted",
          at: hoursAgo(30),
          actorId: buyerId,
          note: "Submitted rental offer.",
        },
        {
          action: "accepted",
          at: hoursAgo(6),
          actorId: sellerId,
          note: "Offer accepted.",
        },
      ],
      negotiationHistory: [
        {
          actorId: buyerId,
          price: 1800,
          message: "Ready to close quickly.",
          at: hoursAgo(30),
        },
      ],
      expiresAt: daysFromNow(2),
    },
  ];

  const offerIds = [];
  for (const offer of offerSeed) {
    const offerId = await upsertOffer(offersCol, offer);
    offerIds.push(offerId);
  }

  const transactionId = await upsertTransaction(transactionsCol, {
    offerId: offerIds[2],
    agreementStatus: "signed",
    paymentMilestones: [
      {
        label: "Booking amount",
        amount: 600,
        status: "paid",
        dueDate: daysFromNow(-1),
      },
      {
        label: "Remaining amount",
        amount: 1200,
        status: "pending",
        dueDate: daysFromNow(6),
      },
    ],
    dueDiligence: {
      status: "completed",
      notes: "Lease terms reviewed and accepted.",
    },
    closingDate: daysFromNow(10),
    finalAmount: 1800,
    currency: "USD",
  });

  const buyerAgentConversationId = buildConversationId(buyerId, agentId);
  const sellerAgentConversationId = buildConversationId(sellerId, agentId);

  const messageSeed = [
    {
      conversationId: buyerAgentConversationId,
      senderId: buyerId,
      receiverId: agentId,
      type: "text",
      body: "Hi, I need a walkthrough of payment options for the skyline apartment.",
      sentAt: hoursAgo(18),
    },
    {
      conversationId: buyerAgentConversationId,
      senderId: agentId,
      receiverId: buyerId,
      type: "text",
      body: "Sure, I can share a full payment plan and arrange a call tomorrow.",
      sentAt: hoursAgo(17),
    },
    {
      conversationId: sellerAgentConversationId,
      senderId: sellerId,
      receiverId: agentId,
      type: "text",
      body: "Please prioritize serious buyers only for this week.",
      sentAt: hoursAgo(12),
    },
  ];

  const messageIds = [];
  for (const message of messageSeed) {
    const messageId = await upsertMessage(messagesCol, message);
    messageIds.push(messageId);
  }

  const notificationSeed = [
    {
      userId: buyerId,
      channel: "inApp",
      title: "Agent responded to your query",
      payload: {
        conversationId: buyerAgentConversationId,
        messageId: String(messageIds[1]),
      },
      read: false,
    },
    {
      userId: agentId,
      channel: "inApp",
      title: "New seller message in inbox",
      payload: {
        conversationId: sellerAgentConversationId,
        messageId: String(messageIds[2]),
      },
      read: false,
    },
    {
      userId: brokerAdminId,
      channel: "inApp",
      title: "Daily pipeline snapshot is ready",
      payload: {
        report: "pipeline",
      },
      read: false,
    },
  ];

  const notificationIds = [];
  for (const notification of notificationSeed) {
    const notificationId = await upsertNotification(notificationsCol, notification);
    notificationIds.push(notificationId);
  }

  const commissionId = await upsertCommission(commissionsCol, {
    transactionId,
    agentId,
    brokerId: brokerAdminId,
    rate: 2.5,
    grossCommission: 45,
    payoutStatus: "pending",
    notes: "Auto-seeded commission for accepted retail lease.",
  });

  await upsertAuditLog(auditLogsCol, {
    actorId: agentId,
    action: "lead.stage.update",
    entityType: "lead",
    entityId: leadIds["lead.nabila@businesscore.dev"],
    before: { stage: "qualified" },
    after: { stage: "offerSent" },
    ip: "127.0.0.1",
    userAgent: "seed-script",
    metadata: { source: "seed" },
    timestamp: hoursAgo(9),
  });

  await upsertAuditLog(auditLogsCol, {
    actorId: sellerId,
    action: "offer.accepted",
    entityType: "offer",
    entityId: offerIds[2],
    before: { status: "submitted" },
    after: { status: "accepted" },
    ip: "127.0.0.1",
    userAgent: "seed-script",
    metadata: { source: "seed" },
    timestamp: hoursAgo(6),
  });

  await upsertAuditLog(auditLogsCol, {
    actorId: brokerAdminId,
    action: "commission.create",
    entityType: "commission",
    entityId: commissionId,
    before: null,
    after: { rate: 2.5, payoutStatus: "pending" },
    ip: "127.0.0.1",
    userAgent: "seed-script",
    metadata: { source: "seed" },
    timestamp: hoursAgo(2),
  });

  const counts = {
    users: await usersCol.countDocuments(),
    properties: await propertiesCol.countDocuments(),
    listings: await listingsCol.countDocuments(),
    leads: await leadsCol.countDocuments(),
    tours: await toursCol.countDocuments(),
    offers: await offersCol.countDocuments(),
    transactions: await transactionsCol.countDocuments(),
    messages: await messagesCol.countDocuments(),
    notifications: await notificationsCol.countDocuments(),
    commissions: await commissionsCol.countDocuments(),
    auditLogs: await auditLogsCol.countDocuments(),
  };

  console.log("\nSeed completed successfully.\n");
  console.log(`Extra properties requested: ${extraPropertiesCount}`);
  console.log(`Properties processed in this run: ${combinedPropertySeed.length}`);
  console.log("Demo login credentials (same password for all):");
  console.log(`Password: ${demoPassword}`);
  console.log("- buyer.demo@businesscore.dev (customer)");
  console.log("- seller.demo@businesscore.dev (customer)");
  console.log("- agent.demo@businesscore.dev (agent)");
  console.log("- broker.demo@businesscore.dev (brokerAdmin)");
  console.log("- superadmin.demo@businesscore.dev (superAdmin)");

  console.log("\nUseful IDs for form-based pages:");
  console.log(`Broker Admin ID: ${String(brokerAdminId)}`);
  console.log(`Super Admin ID: ${String(superAdminId)}`);
  console.log(`Agent ID: ${String(agentId)}`);
  console.log(`Buyer ID: ${String(buyerId)}`);
  console.log(`Seller ID: ${String(sellerId)}`);
  console.log(`Sample Property ID: ${String(propertyIds["skyline-apartment-gulshan"])}`);
  console.log(`Sample Lead ID: ${String(leadIds["lead.nabila@businesscore.dev"])}`);
  console.log(`Sample Tour ID: ${String(tourIds[0])}`);
  console.log(`Sample Offer ID: ${String(offerIds[1])}`);
  console.log(`Sample Transaction ID: ${String(transactionId)}`);
  console.log(`Sample Commission ID: ${String(commissionId)}`);
  console.log(`Sample Message ID: ${String(messageIds[0])}`);
  console.log(`Sample Notification ID: ${String(notificationIds[0])}`);

  console.log("\nCollection counts:");
  console.log(JSON.stringify(counts, null, 2));

  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error("Seed failed:", error);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors during failure handling
  }
  process.exit(1);
});
