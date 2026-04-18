import { NextResponse } from "next/server";

import { requireSession } from "@/lib/auth/access";
import { connectToDatabase } from "@/lib/mongodb";
import { LeadModel } from "@/models/Lead";
import { OfferModel } from "@/models/Offer";
import { PropertyModel } from "@/models/Property";
import { TourModel } from "@/models/Tour";
import { UserModel } from "@/models/User";

const STAFF_ROLES = new Set(["agent", "brokerAdmin", "superAdmin"]);

function toId(value: unknown): string {
  if (!value) {
    return "";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object" && "toString" in value) {
    return String(value);
  }

  return "";
}

export async function GET(request: Request) {
  const auth = await requireSession(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();

    const isStaff = STAFF_ROLES.has(auth.session.role);
    const isAgent = auth.session.role === "agent";

    const leadFilter = isAgent
      ? { assignedAgentId: auth.session.userId }
      : isStaff
        ? {}
        : { customerId: auth.session.userId };

    const offerFilter = isAgent
      ? { agentId: auth.session.userId }
      : isStaff
        ? {}
        : { buyerId: auth.session.userId };

    const [properties, leads, agents, customers, offers] = await Promise.all([
      PropertyModel.find({ status: "active" })
        .sort({ verified: -1, freshnessScore: -1, createdAt: -1 })
        .limit(120)
        .select({
          title: 1,
          price: 1,
          currency: 1,
          purpose: 1,
          propertyType: 1,
          address: 1,
          ownerId: 1,
          agentId: 1,
        })
        .lean(),
      LeadModel.find(leadFilter)
        .sort({ updatedAt: -1 })
        .limit(120)
        .select({
          contact: 1,
          stage: 1,
          propertyId: 1,
          assignedAgentId: 1,
          interestType: 1,
          customerId: 1,
          updatedAt: 1,
        })
        .lean(),
      UserModel.find({ role: "agent", status: "active" })
        .sort({ email: 1 })
        .limit(80)
        .select({ email: 1 })
        .lean(),
      isStaff
        ? UserModel.find({ role: "customer", status: "active" })
            .sort({ email: 1 })
            .limit(120)
            .select({ email: 1 })
            .lean()
        : Promise.resolve([]),
      OfferModel.find(offerFilter)
        .sort({ updatedAt: -1 })
        .limit(120)
        .select({
          status: 1,
          propertyId: 1,
          offeredPrice: 1,
          buyerId: 1,
          sellerId: 1,
          updatedAt: 1,
        })
        .lean(),
    ]);

    const leadIds = leads.map((lead) => lead._id);

    const tours =
      isStaff || leadIds.length > 0
        ? await TourModel.find(
            isAgent
              ? { agentId: auth.session.userId }
              : isStaff
                ? {}
                : {
                    leadId: {
                      $in: leadIds,
                    },
                  },
          )
            .sort({ updatedAt: -1 })
            .limit(120)
            .select({ leadId: 1, propertyId: 1, status: 1, confirmedSlot: 1, updatedAt: 1 })
            .lean()
        : [];

    return NextResponse.json({
      data: {
        scope: isStaff ? "staff" : "customer",
        properties: properties.map((property) => ({
          id: toId(property._id),
          title: property.title,
          city: property.address.city,
          purpose: property.purpose,
          propertyType: property.propertyType,
          price: property.price,
          currency: property.currency,
          ownerId: toId(property.ownerId),
          agentId: toId(property.agentId),
        })),
        leads: leads.map((lead) => ({
          id: toId(lead._id),
          fullName: lead.contact?.fullName || "Unknown",
          email: lead.contact?.email || "",
          stage: lead.stage,
          interestType: lead.interestType,
          propertyId: toId(lead.propertyId),
          assignedAgentId: toId(lead.assignedAgentId),
        })),
        agents: agents.map((agent) => ({
          id: toId(agent._id),
          email: agent.email,
        })),
        customers: customers.map((customer) => ({
          id: toId(customer._id),
          email: customer.email,
        })),
        offers: offers.map((offer) => ({
          id: toId(offer._id),
          status: offer.status,
          propertyId: toId(offer.propertyId),
          offeredPrice: offer.offeredPrice,
          buyerId: toId(offer.buyerId),
          sellerId: toId(offer.sellerId),
        })),
        tours: tours.map((tour) => ({
          id: toId(tour._id),
          status: tour.status,
          leadId: toId(tour.leadId),
          propertyId: toId(tour.propertyId),
          confirmedSlot: tour.confirmedSlot,
        })),
      },
    });
  } catch (error) {
    console.error("Failed to load form lookup data", error);
    return NextResponse.json({ error: "Unable to load lookup data." }, { status: 500 });
  }
}
