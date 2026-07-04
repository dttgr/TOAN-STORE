import 'dotenv/config';
import { executeQuery } from '../src/lib/db/mysql';
import { getMeiliClient, PRODUCT_INDEX, ProductDocument } from '../src/lib/search/meilisearch';

// Env vars loaded via import 'dotenv/config' at top

async function syncProducts() {
  console.log('🔄 Starting Meilisearch sync...');

  try {
    // 1. Fetch all active products
    const products = await executeQuery<any[]>(
      `
      SELECT 
        p.id, 
        p.name, 
        p.slug, 
        p.description, 
        p.short_description, 
        p.price_cache, 
        p.msrp_price, 
        p.is_new_arrival, 
        p.created_at,
        c.name as category_name,
        b.name as brand_name,
        (SELECT url FROM product_images WHERE product_id = p.id AND is_main = 1 LIMIT 1) as main_image,
        (SELECT url FROM product_images WHERE product_id = p.id LIMIT 1) as fallback_image
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE p.deleted_at IS NULL AND p.is_active = 1
    `,
      []
    );

    console.log(`📦 Found ${products.length} products to sync.`);

    if (products.length === 0) {
      console.log('⚠️ No products found. Exiting.');
      process.exit(0);
    }

    // 2. Format documents
    const documents: ProductDocument[] = products.map((p) => {
      // In this project: price_cache is the actual selling price, msrp_price is MSRP (original)
      const price = Number(p.price_cache || p.msrp_price);
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description || '',
        short_description: p.short_description || '',
        price_cache: Number(p.price_cache),
        msrp_price: Number(p.msrp_price || 0),
        current_price: price,
        image_url: p.main_image || p.fallback_image || '',
        category_name: p.category_name || 'Uncategorized',
        brand_name: p.brand_name || 'No Brand',
        is_active: true,
        is_new_arrival: !!p.is_new_arrival,
        created_at: new Date(p.created_at).getTime(),
      };
    });

    // 3. Configure Index
    console.log('⚙️ Configuring index settings...');
    const meili = getMeiliClient();
    const index = meili.index(PRODUCT_INDEX);

    await index.updateSettings({
      searchableAttributes: [
        'name',
        'category_name',
        'brand_name',
        'description',
        'short_description',
      ],
      filterableAttributes: [
        'category_name',
        'brand_name',
        'current_price',
        'is_new_arrival',
        'is_active',
      ],
      sortableAttributes: ['current_price', 'created_at'],
      rankingRules: [
        'words',
        'typo',
        'proximity',
        'attribute',
        'sort',
        'exactness',
        'created_at:desc',
      ],
      synonyms: {
        // Shoe types
        giày: ['giầy', 'shoes', 'sneakers', 'giày dép'],
        giầy: ['giày'],
        sneakers: ['giày', 'shoes', 'giày thể thao'],
        shoes: ['giày', 'sneakers'],
        dép: ['sandals', 'slides'],
        sandals: ['dép'],
        slides: ['dép'],

        // Clothing
        áo: ['shirt', 'top', 'jersey'],
        quần: ['pants', 'shorts', 'trousers'],
        shorts: ['quần short', 'quần đùi'],
        hoodie: ['áo hoodie', 'áo khoác hoodie'],
        jacket: ['áo khoác', 'áo jacket'],
        'áo khoác': ['jacket', 'hoodie', 'windbreaker'],

        // Size & Fit
        size: ['cỡ', 'kích cỡ', 'kích thước'],
        cỡ: ['size'],

        // Activity & Categories
        'chạy bộ': ['running', 'jogging'],
        running: ['chạy bộ', 'jogging'],
        'bóng rổ': ['basketball'],
        basketball: ['bóng rổ'],
        'tập luyện': ['training', 'gym', 'tập gym'],
        training: ['tập luyện', 'gym'],
        'bóng đá': ['football', 'soccer'],
        football: ['bóng đá', 'soccer'],
        soccer: ['bóng đá', 'football'],
        lifestyle: ['đời thường', 'casual'],

        // Colors
        đen: ['black'],
        trắng: ['white'],
        đỏ: ['red'],
        xanh: ['blue', 'xanh dương', 'xanh lá'],
        hồng: ['pink'],

        // Brand terms
        'air max': ['airmax'],
        airmax: ['air max'],
        'air force': ['af1', 'air force 1'],
        af1: ['air force', 'air force 1'],
        jordan: ['air jordan', 'aj'],
        aj: ['jordan', 'air jordan'],
        dunk: ['nike dunk', 'sb dunk'],
        pegasus: ['nike pegasus'],

        // Common shopping terms
        'giảm giá': ['sale', 'khuyến mãi', 'ưu đãi', 'flash sale'],
        sale: ['giảm giá', 'khuyến mãi'],
        mới: ['new', 'new arrival', 'hàng mới'],
        new: ['mới', 'new arrival'],
        nam: ['men', "men's"],
        nữ: ['women', "women's"],
        'trẻ em': ['kids', 'children'],
        kids: ['trẻ em'],
      },
    });

    // 4. Upload Documents
    console.log('🚀 Uploading documents...');
    const task = await index.addDocuments(documents, { primaryKey: 'id' });
    console.log('Task response:', task);
    const taskUid = task.taskUid;

    // Dynamic choice of wait method
    console.log('⏳ Waiting for task completion...');

    if (typeof (meili as any).tasks?.waitForTask === 'function') {
      await (meili as any).tasks.waitForTask(taskUid);
    } else {
      console.log('Falling back to manual polling');
      let status = 'enqueued';
      while (status === 'enqueued' || status === 'processing') {
        await new Promise((resolve) => setTimeout(resolve, 500));
        let taskInfo;
        if (typeof (meili as any).tasks?.getTask === 'function') {
          taskInfo = await (meili as any).tasks.getTask(taskUid);
        } else {
          console.log('❌ Neither getTask nor waitForTask found on Meilisearch client');
          break;
        }
        status = taskInfo.status;
        console.log(`...task status: ${status}`);
      }
    }

    console.log('✅ Sync completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Sync failed:', error);
    process.exit(1);
  }
}

syncProducts();
