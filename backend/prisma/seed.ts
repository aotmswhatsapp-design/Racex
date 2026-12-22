import { Prisma } from "@prisma/client";
import { env } from "../src/config/env";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/password";
import { listCategories, ensureCategory } from "../src/modules/categories/categories.service";

/**
 * Idempotent: safe to run repeatedly. It ensures the operator can always get
 * into the admin panel, and it resets nothing else — running it twice must not
 * rewrite real data beyond the seed admin's password.
 */
const DEFAULT_SETTINGS: Record<string, Prisma.InputJsonValue> = {
  "store.name": "Hunterz Car Accessories",
  "store.phone": "+91 99598 95500",
  "store.email": "hunterzvijaywada@gmail.com",
  "store.address": "Siddhartha Nagar, Vijayawada, Andhra Pradesh 520010",
  "store.gstin": "",
  "tax.enabled": true,
  "tax.ratePercent": 18,
  "tax.split": "intra",
  "order.invoicePrefix": "HZ",
  "order.fittingNote":
    "Bring your vehicle to the store for fitting. Our team will confirm your slot on the number you provided.",
  "inventory.lowStockThreshold": 5,
};

/**
 * The starter catalogue. Ids by slug, so running the seed twice never clones a
 * product; existing rows are left exactly as the shop edited them, including
 * photo changes made from /admin/products.
 */
const PRODUCT_SEED = [
  {
    slug: "quilted-nappa-seat-covers",
    name: "Quilted Nappa Seat Covers",
    category: "Interior",
    summary: "Diamond-quilted nappa leather, stitched to your seat frames and fitted in-house.",
    description:
      "Custom-pattern nappa covers with diamond quilting, contrast stitching and reinforced side bolsters. Fitted to your car's seat frames so there is no loose fabric or slipping on long drives. Available in black, tan and two-tone.",
    price: 1_899_900,
    fittingCharge: 150_000,
    stock: 6,
    trackStock: true,
    featured: true,
    images: ["/products/seat-covers.png"],
  },
  {
    slug: "64-colour-ambient-light-kit",
    name: "64-Colour Ambient Light Kit",
    category: "Lighting",
    summary: "Fibre-optic strips for the dash and doors, controlled from your phone.",
    description:
      "Six metres of fibre-optic strip for dashboard and door trims with a 64-colour controller, music sync and app control. Wiring is hidden behind the panels; nothing is drilled into your trim.",
    price: 449_900,
    fittingCharge: 50_000,
    stock: 12,
    trackStock: true,
    featured: true,
    images: ["/products/ambient-light.png"],
  },
  {
    slug: "android-stereo-carplay",
    name: "10.1\" Android Stereo with CarPlay",
    category: "Audio & Tech",
    summary: "Touchscreen head unit with wireless CarPlay, Android Auto and a rear camera.",
    description:
      "A 10.1-inch floating display with wireless CarPlay and Android Auto, built-in navigation, hands-free calling and support for a reversing camera. Supplied with a car-specific fascia and CAN-bus adapter.",
    price: 2_499_900,
    fittingCharge: 120_000,
    stock: 4,
    trackStock: true,
    featured: true,
    images: ["/products/android-stereo.png"],
  },
  {
    slug: "2k-dual-dash-camera",
    name: "2K Dual Dash Camera",
    category: "Safety",
    summary: "Front and rear recording, looped to a card, hidden wiring.",
    description:
      "2K front and 1080p rear recording with night vision, parking-mode impact detection and a 64 GB card included. Wired through the headliner so no cable crosses the windscreen.",
    price: 799_900,
    fittingCharge: 60_000,
    stock: 10,
    trackStock: true,
    featured: false,
    images: ["/products/dash-camera.png"],
  },
  {
    slug: "17-inch-machined-alloy-wheels",
    name: "17\" Machined Alloy Wheels — Set of 4",
    category: "Wheels & Tyres",
    summary: "Machine-finished black alloys, balanced and fitted with new valves.",
    description:
      "A set of four 17-inch machine-finished alloys with a polished face and gloss-black barrel. Computer-balanced before fitting, with new valves and a torque check at handover. Tell us your car and we will confirm the offset.",
    price: 4_200_000,
    fittingCharge: 180_000,
    stock: 3,
    trackStock: true,
    featured: true,
    images: ["/products/alloy-wheels.png"],
  },
  {
    slug: "7d-custom-floor-mats",
    name: "7D Custom-Fit Floor Mats",
    category: "Interior",
    summary: "Layered leatherette mats cut for your footwells, orange contrast stitch.",
    description:
      "Seven-layer leatherette mats laser-cut for your car's footwells, including the transmission tunnel and boot lip. Water-resistant top layer with anti-skid backing, finished with contrast stitching.",
    price: 549_900,
    fittingCharge: 0,
    stock: 15,
    trackStock: true,
    featured: false,
    images: ["/products/floor-mats.png"],
  },
  {
    slug: "full-body-paint-protection-film",
    name: "Full-Body Paint Protection Film",
    category: "Protection",
    summary: "Self-healing TPU film plotted for your panels and installed in-house.",
    description:
      "Self-healing TPU film applied to the bonnet, bumpers, mirrors and high-impact panels after a full decontamination wash. Plotted per car, edges tucked, with a written warranty on the film.",
    price: 8_999_900,
    fittingCharge: 0,
    stock: 0,
    trackStock: false,
    featured: false,
    images: ["/services/paint-protection-film.png"],
  },
  {
    slug: "ceramic-coating-five-year-shield",
    name: "Ceramic Coating — 5-Year Shield",
    category: "Detailing",
    summary: "Multi-layer graphene ceramic with paint correction before application.",
    description:
      "Two-stage machine correction followed by a multi-layer graphene ceramic coat, cured in our bay. Includes a five-year maintenance schedule and one free annual top-up.",
    price: 2_499_900,
    fittingCharge: 0,
    stock: 0,
    trackStock: false,
    featured: false,
    images: ["/services/ceramic-coating.png"],
  },
] as const;

async function main(): Promise<void> {
  const email = env.SEED_ADMIN_EMAIL.toLowerCase();
  const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);

  const existing = await prisma.user.findUnique({ where: { email } });

  const admin = existing
    ? await prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash, role: "ADMIN", isActive: true },
      })
    : await prisma.user.create({
        data: {
          email,
          name: "Hunterz Admin",
          passwordHash,
          role: "ADMIN",
          emailVerifiedAt: new Date(),
        },
      });

  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await prisma.setting.upsert({
      where: { key },
      // `update: {}` on purpose — existing values are configuration, not seed data.
      update: {},
      create: { key, value },
    });
  }

  for (const product of PRODUCT_SEED) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      // Never rewrite a product the shop has edited from the dashboard.
      update: {},
      create: {
        slug: product.slug,
        name: product.name,
        summary: product.summary,
        description: product.description,
        category: product.category,
        price: product.price,
        fittingCharge: product.fittingCharge,
        stock: product.stock,
        trackStock: product.trackStock,
        featured: product.featured,
        images: [...product.images],
        status: "PUBLISHED",
      },
    });
  }

  // Categories are the vocabulary every dropdown and filter reads. The seed
  // only ever adds names; anything the shop renamed stays renamed.
  for (const product of PRODUCT_SEED) {
    await ensureCategory(product.category);
  }

  const productCategories = await prisma.product.findMany({ select: { category: true } });

  for (const row of productCategories) {
    if (row.category) await ensureCategory(row.category);
  }

  const categories = await listCategories();

  console.log(
    [
      "",
      "Seed complete.",
      `  admin:      ${admin.email} (${existing ? "password reset" : "created"})`,
      `  settings:   ${Object.keys(DEFAULT_SETTINGS).length} keys ensured`,
      `  products:   ${PRODUCT_SEED.length} catalogue entries ensured`,
      `  categories: ${categories.length} (${categories.map((row) => row.name).join(", ")})`,
      "",
    ].join("\n"),
  );
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
