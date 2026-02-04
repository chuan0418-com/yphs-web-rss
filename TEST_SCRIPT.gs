/**
 * 測試腳本 - 用於測試新功能
 */

/**
 * 測試單一類別 (不含內文)
 */
function test1_SingleCategory() {
  Logger.log('=== 測試 1: 單一類別 (永平快訊) ===');
  
  const html = fetchHtml(CATEGORIES.news.url);
  if (!html) {
    Logger.log('❌ 無法抓取頁面');
    return;
  }
  
  const announcements = parseAnnouncements(html, CATEGORIES.news);
  Logger.log(`✓ 找到 ${announcements.length} 筆公告`);
  
  if (announcements.length > 0) {
    Logger.log('\n前 3 筆:');
    announcements.slice(0, 3).forEach((item, i) => {
      Logger.log(`${i+1}. ${item.title}`);
      Logger.log(`   日期: ${item.pubDate.toLocaleDateString('zh-TW')}`);
      Logger.log(`   單位: ${item.department}`);
      Logger.log(`   連結: ${item.link}`);
    });
  }
  
  const feed = generateRssFeed(announcements.slice(0, 5), CATEGORIES.news.name);
  Logger.log(`\n✓ RSS Feed 生成成功 (長度: ${feed.length} 字元)`);
}

/**
 * 測試多類別合併
 */
function test2_MultipleCategories() {
  Logger.log('=== 測試 2: 多類別合併 ===');
  
  const categories = ['news', 'admin', 'honors'];
  let allAnnouncements = [];
  
  categories.forEach(catKey => {
    const cat = CATEGORIES[catKey];
    Logger.log(`\n抓取 ${cat.name}...`);
    
    const html = fetchHtml(cat.url);
    if (html) {
      const announcements = parseAnnouncements(html, cat);
      allAnnouncements = allAnnouncements.concat(announcements);
      Logger.log(`✓ 找到 ${announcements.length} 筆`);
    } else {
      Logger.log('❌ 抓取失敗');
    }
    
    Utilities.sleep(1000);
  });
  
  Logger.log(`\n總共 ${allAnnouncements.length} 筆公告`);
  
  // 排序
  allAnnouncements.sort((a, b) => b.pubDate - a.pubDate);
  
  Logger.log('最新的 5 筆:');
  allAnnouncements.slice(0, 5).forEach((item, i) => {
    Logger.log(`${i+1}. [${item.category}] ${item.title}`);
  });
  
  const feed = generateRssFeed(allAnnouncements.slice(0, 10), '合併公告');
  Logger.log(`\n✓ RSS Feed 生成成功 (長度: ${feed.length} 字元)`);
}

/**
 * 測試全部類別
 */
function test3_AllCategories() {
  Logger.log('=== 測試 3: 所有類別 ===');
  
  let allAnnouncements = [];
  const startTime = new Date();
  
  Object.keys(CATEGORIES).forEach(catKey => {
    const cat = CATEGORIES[catKey];
    Logger.log(`\n抓取 ${cat.name}...`);
    
    const html = fetchHtml(cat.url);
    if (html) {
      const announcements = parseAnnouncements(html, cat);
      allAnnouncements = allAnnouncements.concat(announcements);
      Logger.log(`✓ ${announcements.length} 筆`);
    }
    
    Utilities.sleep(1000);
  });
  
  const endTime = new Date();
  const duration = (endTime - startTime) / 1000;
  
  Logger.log(`\n執行時間: ${duration} 秒`);
  Logger.log(`總計: ${allAnnouncements.length} 筆公告`);
  
  // 統計各類別數量
  const categoryCount = {};
  allAnnouncements.forEach(item => {
    categoryCount[item.category] = (categoryCount[item.category] || 0) + 1;
  });
  
  Logger.log('\n各類別數量:');
  Object.keys(categoryCount).forEach(cat => {
    Logger.log(`  ${cat}: ${categoryCount[cat]} 筆`);
  });
}

/**
 * 測試內文擷取 (單篇)
 */
function test4_ContentFetchSingle() {
  Logger.log('=== 測試 4: 內文擷取 (單篇) ===');
  
  // 先抓一篇公告
  const html = fetchHtml(CATEGORIES.news.url);
  const announcements = parseAnnouncements(html, CATEGORIES.news);
  
  if (announcements.length === 0) {
    Logger.log('❌ 沒有找到公告');
    return;
  }
  
  const firstAnnouncement = announcements[0];
  Logger.log(`測試文章: ${firstAnnouncement.title}`);
  Logger.log(`連結: ${firstAnnouncement.link}`);
  
  const startTime = new Date();
  const content = fetchArticleContent(firstAnnouncement.link);
  const endTime = new Date();
  const duration = (endTime - startTime) / 1000;
  
  if (content) {
    Logger.log(`\n✓ 成功擷取內文 (耗時 ${duration} 秒)`);
    Logger.log(`內文長度: ${content.length} 字元`);
    Logger.log(`\n前 200 字:\n${content.substring(0, 200)}...`);
  } else {
    Logger.log('❌ 無法擷取內文');
  }
}

/**
 * 測試批次內文擷取
 */
function test5_ContentFetchBatch() {
  Logger.log('=== 測試 5: 批次內文擷取 ===');
  
  const html = fetchHtml(CATEGORIES.news.url);
  const announcements = parseAnnouncements(html, CATEGORIES.news);
  
  Logger.log(`找到 ${announcements.length} 筆公告`);
  Logger.log('嘗試擷取前 5 篇的內文...\n');
  
  const startTime = new Date();
  const withContent = batchFetchContent(announcements.slice(0, 5), 5);
  const endTime = new Date();
  const duration = (endTime - startTime) / 1000;
  
  Logger.log(`\n執行時間: ${duration} 秒`);
  
  let successCount = 0;
  withContent.forEach((item, i) => {
    if (item.content) {
      successCount++;
      Logger.log(`${i+1}. ✓ ${item.title} (${item.content.length} 字元)`);
    } else {
      Logger.log(`${i+1}. ❌ ${item.title}`);
    }
  });
  
  Logger.log(`\n成功率: ${successCount}/${withContent.length}`);
  
  // 生成包含內文的 RSS
  const feed = generateRssFeed(withContent, CATEGORIES.news.name);
  Logger.log(`✓ RSS Feed 生成成功 (長度: ${feed.length} 字元)`);
}

/**
 * 測試快取機制
 */
function test6_CacheMechanism() {
  Logger.log('=== 測試 6: 快取機制 ===');
  
  const testKey = 'test_cache_key';
  const testValue = 'This is a test value';
  
  // 測試設定快取
  Logger.log('設定快取...');
  const setResult = setCache(testKey, testValue, 300);
  Logger.log(setResult ? '✓ 設定成功' : '❌ 設定失敗');
  
  // 測試讀取快取
  Logger.log('\n讀取快取...');
  const getValue = getCache(testKey);
  
  if (getValue === testValue) {
    Logger.log('✓ 快取讀取成功');
    Logger.log(`值: ${getValue}`);
  } else {
    Logger.log('❌ 快取讀取失敗');
  }
  
  // 測試 Feed 快取
  Logger.log('\n測試 Feed 快取...');
  const cacheKey = 'feed_news_false';
  
  // 第一次 (無快取)
  const start1 = new Date();
  const cached1 = getCache(cacheKey);
  const time1 = (new Date() - start1);
  Logger.log(`第一次讀取: ${cached1 ? '命中' : '未命中'} (${time1}ms)`);
  
  if (!cached1) {
    // 生成並快取
    const html = fetchHtml(CATEGORIES.news.url);
    const announcements = parseAnnouncements(html, CATEGORIES.news);
    const feed = generateRssFeed(announcements.slice(0, 5), CATEGORIES.news.name);
    setCache(cacheKey, feed);
    Logger.log('✓ Feed 已快取');
  }
  
  // 第二次 (應該命中快取)
  const start2 = new Date();
  const cached2 = getCache(cacheKey);
  const time2 = (new Date() - start2);
  Logger.log(`第二次讀取: ${cached2 ? '✓ 命中' : '❌ 未命中'} (${time2}ms)`);
}

/**
 * 完整流程測試
 */
function test7_FullWorkflow() {
  Logger.log('=== 測試 7: 完整流程 (模擬真實請求) ===');
  
  // 模擬請求: 多類別 + 內文
  const categories = ['news', 'admin'];
  const fetchContent = true;
  const contentLimit = 3;
  
  Logger.log(`參數: category=${categories.join(',')}, content=${fetchContent}, contentLimit=${contentLimit}\n`);
  
  const startTime = new Date();
  let allAnnouncements = [];
  
  // 抓取各類別
  categories.forEach(catKey => {
    const cat = CATEGORIES[catKey];
    Logger.log(`抓取 ${cat.name}...`);
    
    const html = fetchHtml(cat.url);
    if (html) {
      const announcements = parseAnnouncements(html, cat);
      allAnnouncements = allAnnouncements.concat(announcements);
      Logger.log(`✓ ${announcements.length} 筆`);
    }
    
    Utilities.sleep(1000);
  });
  
  // 排序
  allAnnouncements.sort((a, b) => b.pubDate - a.pubDate);
  Logger.log(`\n總計 ${allAnnouncements.length} 筆，取前 20 筆`);
  
  const limited = allAnnouncements.slice(0, 20);
  
  // 擷取內文
  if (fetchContent) {
    Logger.log(`\n擷取前 ${contentLimit} 篇內文...`);
    batchFetchContent(limited, contentLimit);
    
    const withContentCount = limited.filter(a => a.content).length;
    Logger.log(`✓ 成功擷取 ${withContentCount} 篇`);
  }
  
  // 生成 RSS
  const feed = generateRssFeed(limited, categories.map(c => CATEGORIES[c].name).join(' + '));
  
  const endTime = new Date();
  const duration = (endTime - startTime) / 1000;
  
  Logger.log(`\n執行時間: ${duration} 秒`);
  Logger.log(`Feed 大小: ${(feed.length / 1024).toFixed(2)} KB`);
  Logger.log('✓ 完整流程測試成功');
  
  if (duration > 25) {
    Logger.log('\n⚠️  警告: 執行時間接近 30 秒限制!');
    Logger.log('建議減少 contentLimit 或類別數量');
  }
}

/**
 * 執行所有測試
 */
function runAllTests() {
  Logger.log('╔════════════════════════════════════════╗');
  Logger.log('║    永平高中 RSS Feed 完整測試套件      ║');
  Logger.log('╚════════════════════════════════════════╝\n');
  
  const tests = [
    test1_SingleCategory,
    test2_MultipleCategories,
    test3_AllCategories,
    test4_ContentFetchSingle,
    test5_ContentFetchBatch,
    test6_CacheMechanism,
    test7_FullWorkflow
  ];
  
  const startTime = new Date();
  
  tests.forEach((testFunc, index) => {
    try {
      Logger.log('\n' + '='.repeat(50));
      testFunc();
      Logger.log('\n✓ 測試通過\n');
    } catch (error) {
      Logger.log(`\n❌ 測試失敗: ${error.message}`);
      Logger.log(error.stack);
    }
    
    // 測試間延遲
    if (index < tests.length - 1) {
      Utilities.sleep(2000);
    }
  });
  
  const endTime = new Date();
  const totalDuration = (endTime - startTime) / 1000;
  
  Logger.log('\n' + '='.repeat(50));
  Logger.log(`總執行時間: ${totalDuration} 秒`);
  Logger.log('所有測試完成!');
}

/**
 * 快速測試 - 只測試基本功能
 */
function quickTest() {
  Logger.log('=== 快速測試 ===\n');
  
  // 測試 1: 單一類別
  Logger.log('1. 測試單一類別...');
  const html1 = fetchHtml(CATEGORIES.news.url);
  const announcements1 = parseAnnouncements(html1, CATEGORIES.news);
  Logger.log(`   ✓ 找到 ${announcements1.length} 筆公告\n`);
  
  // 測試 2: 多類別合併
  Logger.log('2. 測試多類別合併...');
  const html2 = fetchHtml(CATEGORIES.admin.url);
  const announcements2 = parseAnnouncements(html2, CATEGORIES.admin);
  const combined = announcements1.concat(announcements2);
  Logger.log(`   ✓ 合併後共 ${combined.length} 筆\n`);
  
  // 測試 3: 內文擷取
  if (announcements1.length > 0) {
    Logger.log('3. 測試內文擷取...');
    const content = fetchArticleContent(announcements1[0].link);
    if (content) {
      Logger.log(`   ✓ 成功擷取內文 (${content.length} 字元)\n`);
    } else {
      Logger.log('   ⚠️  無法擷取內文\n');
    }
  }
  
  // 測試 4: RSS 生成
  Logger.log('4. 測試 RSS 生成...');
  const feed = generateRssFeed(combined.slice(0, 5), '測試 Feed');
  Logger.log(`   ✓ Feed 生成成功 (${(feed.length / 1024).toFixed(2)} KB)\n`);
  
  Logger.log('快速測試完成! ✓');
}
