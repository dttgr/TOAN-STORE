import dotenv from 'dotenv';
dotenv.config();

import { db } from '../src/lib/db/drizzle';
import { categories, categoryAttributes } from '../src/lib/db/schema';
import {
  CATEGORY_PRESETS,
  CategoryAttributesRepository,
} from '../src/lib/db/repositories/categoryAttributes';
import { eq } from 'drizzle-orm';

async function seedCategoryAttributes() {
  console.log(
    'Seeding category_attributes in MySQL database on port:',
    process.env.DB_PORT || 3307
  );

  const allCategories = await db.select().from(categories);
  console.log(
    `Found ${allCategories.length} categories:`,
    allCategories.map((c) => c.name)
  );

  for (const cat of allCategories) {
    const preset = CategoryAttributesRepository.detectCategoryPreset(`${cat.name} ${cat.slug}`);
    console.log(`Category: ${cat.name} (${cat.slug}) -> detected preset: ${preset.type}`);

    for (const attr of preset.attributes) {
      const existing = await db
        .select()
        .from(categoryAttributes)
        .where(eq(categoryAttributes.categoryId, cat.id));

      const found = existing.find((e) => e.name === attr.name);
      if (!found) {
        await db.insert(categoryAttributes).values({
          categoryId: cat.id,
          name: attr.name,
          type: attr.type,
          isFilterable: 1,
          isRequired: 0,
          options: attr.options ? attr.options : null,
        });
        console.log(`  + Added attribute: "${attr.name}" with options:`, attr.options);
      }
    }
  }

  console.log('Successfully seeded category_attributes into MySQL database!');
  process.exit(0);
}

seedCategoryAttributes().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
