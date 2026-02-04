/**
 * 永平高中公告 RSS Feed 生成器 (進階版)
 * 特色:
 * - 快取機制 (減少對學校網站的負載)
 * - 更完善的錯誤處理
 * - 支援 CORS
 * - 記錄統計資訊
 */

// 快取設定
const CACHE_DURATION = 1800; // 快取時間 30 分鐘 (秒)
const MAX_RETRIES = 3; // 最大重試次數

// 公告類別設定
const CATEGORIES = {
  news: {
    name: '永平快訊',
    url: 'https://www.yphs.ntpc.edu.tw/p/403-1000-23-1.php',
    param: 'r23'
  },
  admin: {
    name: '行政公告',
    url: 'https://www.yphs.ntpc.edu.tw/p/403-1000-43-1.php',
    param: 'r43'
  },
  honors: {
    name: '榮譽榜',
    url: 'https://www.yphs.ntpc.edu.tw/p/403-1000-142-1.php',
    param: 'r142'
  },
  activities: {
    name: '學生活動區',
    url: 'https://www.yphs.ntpc.edu.tw/p/403-1000-46-1.php',
    param: 'r46'
  },
  training: {
    name: '教師進修公告',
    url: 'https://www.yphs.ntpc.edu.tw/p/403-1000-44-1.php',
    param: 'r44'
  },
  personnel: {
    name: '人事室公告',
    url: 'https://www.yphs.ntpc.edu.tw/p/403-1000-708-1.php',
    param: 'r708'
  }
};

// 特殊類別：全部
const ALL_CATEGORY = 'all';

/**
 * 取得快取
 */
function getCache(key) {
  const cache = CacheService.getScriptCache();
  const cached = cache.get(key);
  
  if (cached) {
    Logger.log(`Cache hit for: ${key}`);
    return cached;
  }
  
  Logger.log(`Cache miss for: ${key}`);
  return null;
}

/**
 * 設定快取
 */
function setCache(key, value, duration = CACHE_DURATION) {
  try {
    const cache = CacheService.getScriptCache();
    cache.put(key, value, duration);
    Logger.log(`Cached: ${key} for ${duration} seconds`);
    return true;
  } catch (error) {
    Logger.log(`Cache error: ${error.message}`);
    return false;
  }
}

/**
 * 取得 HTML 內容 (帶重試機制)
 */
function fetchHtml(url, retries = MAX_RETRIES) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      Logger.log(`Fetching ${url} (attempt ${attempt}/${retries})`);
      
      const response = UrlFetchApp.fetch(url, {
        muteHttpExceptions: true,
        followRedirects: true,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; YPHS-RSS-Bot/1.0)'
        }
      });
      
      const responseCode = response.getResponseCode();
      
      if (responseCode === 200) {
        Logger.log(`Success: ${url}`);
        return response.getContentText();
      }
      
      Logger.log(`HTTP ${responseCode} for ${url}`);
      
      // 如果是 4xx 錯誤,不重試
      if (responseCode >= 400 && responseCode < 500) {
        break;
      }
      
      // 等待後重試 (指數退避)
      if (attempt < retries) {
        Utilities.sleep(1000 * Math.pow(2, attempt - 1));
      }
      
    } catch (error) {
      Logger.log(`Fetch error (attempt ${attempt}): ${error.message}`);
      
      if (attempt < retries) {
        Utilities.sleep(1000 * Math.pow(2, attempt - 1));
      }
    }
  }
  
  return null;
}

/**
 * 解析公告列表
 */
function parseAnnouncements(html, category) {
  const announcements = [];
  
  if (!html) {
    Logger.log(`No HTML to parse for ${category.name}`);
    return announcements;
  }
  
  try {
    // 清理 HTML
    html = html.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    
    // 模式 1: 表格格式
    const tableRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let matches;
    
    while ((matches = tableRegex.exec(html)) !== null) {
      const row = matches[1];
      
      // 跳過表頭
      if (row.includes('<th') || row.includes('標題') || row.includes('發佈')) {
        continue;
      }
      
      // 提取連結和標題
      const linkRegex = /<a[^>]*href=["']([^"']*?)["'][^>]*>([\s\S]*?)<\/a>/i;
      const linkMatch = linkRegex.exec(row);
      
      if (linkMatch) {
        let url = linkMatch[1].trim();
        let title = linkMatch[2].replace(/<[^>]+>/g, '').trim();
        
        // 跳過空標題
        if (!title) continue;
        
        // 確保是完整URL
        if (url.startsWith('/')) {
          url = 'https://www.yphs.ntpc.edu.tw' + url;
        }
        
        // 提取日期
        const dateRegex = /(\d{4})-(\d{2})-(\d{2})/;
        const dateMatch = row.match(dateRegex);
        let pubDate = dateMatch ? new Date(dateMatch[0]) : new Date();
        
        // 確保日期有效
        if (isNaN(pubDate.getTime())) {
          pubDate = new Date();
        }
        
        // 提取發布單位
        let department = '';
        const tdRegex = /<td[^>]*>([^<]+)<\/td>/g;
        let tdMatches = [...row.matchAll(tdRegex)];
        
        if (tdMatches.length >= 2) {
          department = tdMatches[tdMatches.length - 1][1].trim();
        }
        
        announcements.push({
          title: title,
          link: url,
          pubDate: pubDate,
          department: department,
          category: category.name,
          guid: url // 使用 URL 作為唯一識別
        });
      }
    }
    
    // 模式 2: 如果表格解析失敗,嘗試直接連結列表
    if (announcements.length === 0) {
      Logger.log(`Trying alternative parsing for ${category.name}`);
      
      const directLinkRegex = /<a[^>]*href=["']([^"']*\/p\/406[^"']*)["'][^>]*>([^<]+)<\/a>/gi;
      let match;
      
      while ((match = directLinkRegex.exec(html)) !== null) {
        let url = match[1];
        const title = match[2].trim();
        
        // 跳過特殊連結
        if (!title || title.includes('更多') || title.includes('...')) {
          continue;
        }
        
        if (url.startsWith('/')) {
          url = 'https://www.yphs.ntpc.edu.tw' + url;
        }
        
        announcements.push({
          title: title,
          link: url,
          pubDate: new Date(),
          department: '',
          category: category.name,
          guid: url
        });
      }
    }
    
    Logger.log(`Parsed ${announcements.length} announcements for ${category.name}`);
    
  } catch (error) {
    Logger.log(`Parse error for ${category.name}: ${error.message}`);
    Logger.log(error.stack);
  }
  
  return announcements;
}

/**
 * 擷取文章內文
 */
function fetchArticleContent(url) {
  // 檢查快取
  const cacheKey = `content_${Utilities.base64Encode(url)}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return cached;
  }
  
  try {
    Logger.log(`Fetching content from: ${url}`);
    
    const html = fetchHtml(url);
    if (!html) {
      return null;
    }
    
    // 解析內文
    let content = '';
    
    // 方法 1: 尋找主要內容區域
    const mainContentRegex = /<div[^>]*class=["'][^"']*ptbox[^"']*["'][^>]*>([\s\S]*?)<\/div>/i;
    let match = mainContentRegex.exec(html);
    
    if (match) {
      content = match[1];
    } else {
      // 方法 2: 尋找包含文章內容的區域
      const contentRegex = /<div[^>]*id=["']content["'][^>]*>([\s\S]*?)<\/div>/i;
      match = contentRegex.exec(html);
      if (match) {
        content = match[1];
      }
    }
    
    if (!content) {
      // 方法 3: 尋找 start-C 區域
      const startCRegex = /id=["']start-C["'][^>]*>([\s\S]*?)(?=<div|<footer|$)/i;
      match = startCRegex.exec(html);
      if (match) {
        content = match[1];
      }
    }
    
    if (content) {
      // 清理 HTML
      content = cleanHtmlContent(content);
      
      // 限制長度 (避免 RSS 太大)
      if (content.length > 2000) {
        content = content.substring(0, 2000) + '...';
      }
      
      // 快取結果 (較長時間，因為文章內容不常變)
      setCache(cacheKey, content, 7200); // 快取 2 小時
      
      return content;
    }
    
  } catch (error) {
    Logger.log(`Error fetching content from ${url}: ${error.message}`);
  }
  
  return null;
}

/**
 * 清理 HTML 內容
 */
function cleanHtmlContent(html) {
  if (!html) return '';
  
  // 移除 script 和 style 標籤
  html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  
  // 移除註解
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  
  // 移除多餘的空白
  html = html.replace(/\s+/g, ' ');
  html = html.replace(/>\s+</g, '><');
  
  // 保留基本的格式標籤，移除其他屬性
  html = html.replace(/<(\w+)[^>]*>/gi, function(match, tag) {
    const allowedTags = ['p', 'br', 'div', 'span', 'strong', 'b', 'em', 'i', 'u', 'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'table', 'tr', 'td', 'th'];
    
    if (allowedTags.includes(tag.toLowerCase())) {
      // 保留 a 標籤的 href
      if (tag.toLowerCase() === 'a') {
        const hrefMatch = match.match(/href=["']([^"']*)["']/i);
        if (hrefMatch) {
          return `<${tag} href="${hrefMatch[1]}">`;
        }
      }
      return `<${tag}>`;
    }
    return '';
  });
  
  // 清理空標籤
  html = html.replace(/<(\w+)><\/\1>/gi, '');
  
  // 轉換換行
  html = html.replace(/<br\s*\/?>/gi, '\n');
  html = html.replace(/<\/p>/gi, '\n\n');
  html = html.replace(/<p>/gi, '');
  
  // Trim
  html = html.trim();
  
  return html;
}

/**
 * 批次擷取多篇文章內文
 */
function batchFetchContent(announcements, maxFetch = 10) {
  let fetchedCount = 0;
  
  announcements.forEach(item => {
    if (fetchedCount >= maxFetch) {
      return;
    }
    
    if (!item.content) {
      const content = fetchArticleContent(item.link);
      if (content) {
        item.content = content;
        fetchedCount++;
        
        // 避免請求過快
        if (fetchedCount < maxFetch) {
          Utilities.sleep(500);
        }
      }
    }
  });
  
  Logger.log(`Fetched content for ${fetchedCount} articles`);
  return announcements;
}

/**
 * 生成 RSS Feed (XML)
 */
function generateRssFeed(announcements, categoryName) {
  const now = new Date().toUTCString();
  const channelTitle = `新北市立永平高級中學 - ${categoryName}`;
  const channelLink = 'https://www.yphs.ntpc.edu.tw/';
  const channelDescription = `永平高中${categoryName}的最新公告`;
  
  // XML 轉義函數
  function escapeXml(unsafe) {
    return unsafe
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
  
  let rss = '<?xml version="1.0" encoding="UTF-8"?>\n';
  rss += '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n';
  rss += '  <channel>\n';
  rss += `    <title><![CDATA[${channelTitle}]]></title>\n`;
  rss += `    <link>${channelLink}</link>\n`;
  rss += `    <description><![CDATA[${channelDescription}]]></description>\n`;
  rss += `    <language>zh-TW</language>\n`;
  rss += `    <lastBuildDate>${now}</lastBuildDate>\n`;
  rss += `    <generator>Google Apps Script RSS Generator v2.0</generator>\n`;
  
  // 依日期排序 (最新的在前)
  announcements.sort((a, b) => b.pubDate - a.pubDate);
  
  announcements.forEach(item => {
    rss += '    <item>\n';
    rss += `      <title><![CDATA[${item.title}]]></title>\n`;
    rss += `      <link>${escapeXml(item.link)}</link>\n`;
    rss += `      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>\n`;
    rss += `      <pubDate>${item.pubDate.toUTCString()}</pubDate>\n`;
    
    // 組合描述內容
    let description = '';
    
    // 如果有內文，使用內文
    if (item.content) {
      description = item.content;
      
      // 加上發布資訊
      if (item.department) {
        description = `<p><strong>發布單位:</strong> ${item.department}</p>\n<hr/>\n${description}`;
      }
    } else {
      // 沒有內文，使用簡單描述
      description = item.title;
      if (item.department) {
        description += `\n\n發布單位: ${item.department}`;
      }
    }
    
    rss += `      <description><![CDATA[${description}]]></description>\n`;
    rss += `      <category><![CDATA[${item.category}]]></category>\n`;
    
    if (item.department) {
      rss += `      <dc:creator><![CDATA[${item.department}]]></dc:creator>\n`;
    }
    
    rss += '    </item>\n';
  });
  
  rss += '  </channel>\n';
  rss += '</rss>';
  
  return rss;
}

/**
 * 記錄訪問統計
 */
function logAccess(category) {
  try {
    const properties = PropertiesService.getScriptProperties();
    const key = `stats_${category}`;
    const count = parseInt(properties.getProperty(key) || '0') + 1;
    properties.setProperty(key, count.toString());
    properties.setProperty(`stats_${category}_last`, new Date().toISOString());
  } catch (error) {
    Logger.log(`Stats error: ${error.message}`);
  }
}

/**
 * 取得統計資訊
 */
function getStats() {
  const properties = PropertiesService.getScriptProperties();
  const stats = {};
  
  Object.keys(CATEGORIES).forEach(key => {
    stats[key] = {
      count: parseInt(properties.getProperty(`stats_${key}`) || '0'),
      last: properties.getProperty(`stats_${key}_last`) || 'Never'
    };
  });
  
  return stats;
}

/**
 * Web App GET 處理器
 */
function doGet(e) {
  const categoryParam = e.parameter.category || 'news';
  const nocache = e.parameter.nocache === 'true';
  const fetchContent = e.parameter.content === 'true'; // 是否擷取內文
  const contentLimit = parseInt(e.parameter.contentLimit) || 10; // 最多擷取幾篇內文
  
  // 特殊路徑: 顯示統計
  if (categoryParam === 'stats') {
    const stats = getStats();
    return ContentService.createTextOutput(JSON.stringify(stats, null, 2))
      .setMimeType(ContentService.MimeType.JSON);
  }
  
  // 特殊路徑: 清除快取
  if (categoryParam === 'clearcache') {
    const cache = CacheService.getScriptCache();
    cache.removeAll(Object.keys(CATEGORIES).map(k => `feed_${k}`));
    cache.remove('feed_all');
    return ContentService.createTextOutput('Cache cleared')
      .setMimeType(ContentService.MimeType.TEXT);
  }
  
  try {
    let allAnnouncements = [];
    let categoryName = '';
    let categories = [];
    
    // 處理分類參數
    if (categoryParam === ALL_CATEGORY) {
      // 全部分類
      categories = Object.keys(CATEGORIES);
      categoryName = '所有公告';
    } else if (categoryParam.includes(',')) {
      // 多個分類 (例如: news,admin,honors)
      categories = categoryParam.split(',').map(c => c.trim());
      
      // 驗證所有分類都存在
      const invalidCategories = categories.filter(c => !CATEGORIES[c]);
      if (invalidCategories.length > 0) {
        return ContentService.createTextOutput(
          `Invalid categories: ${invalidCategories.join(', ')}\n` +
          `Available: ${Object.keys(CATEGORIES).join(', ')}, ${ALL_CATEGORY}`
        ).setMimeType(ContentService.MimeType.TEXT);
      }
      
      categoryName = categories.map(c => CATEGORIES[c].name).join(' + ');
    } else {
      // 單一分類
      if (!CATEGORIES[categoryParam]) {
        return ContentService.createTextOutput(
          `Invalid category: ${categoryParam}\n` +
          `Available: ${Object.keys(CATEGORIES).join(', ')}, ${ALL_CATEGORY}`
        ).setMimeType(ContentService.MimeType.TEXT);
      }
      categories = [categoryParam];
      categoryName = CATEGORIES[categoryParam].name;
    }
    
    const cacheKey = `feed_${categoryParam}_${fetchContent}`;
    
    // 記錄訪問
    logAccess(categoryParam);
    
    // 檢查快取
    if (!nocache) {
      const cachedFeed = getCache(cacheKey);
      if (cachedFeed) {
        Logger.log(`Returning cached feed for: ${categoryParam}`);
        return ContentService.createTextOutput(cachedFeed)
          .setMimeType(ContentService.MimeType.RSS);
      }
    }
    
    // 抓取各個分類的公告
    Logger.log(`Fetching ${categories.length} categories: ${categories.join(', ')}`);
    
    for (let i = 0; i < categories.length; i++) {
      const catKey = categories[i];
      const categoryConfig = CATEGORIES[catKey];
      
      Logger.log(`Fetching ${categoryConfig.name}...`);
      
      const html = fetchHtml(categoryConfig.url);
      
      if (html) {
        const announcements = parseAnnouncements(html, categoryConfig);
        allAnnouncements = allAnnouncements.concat(announcements);
        Logger.log(`Got ${announcements.length} announcements from ${categoryConfig.name}`);
      } else {
        Logger.log(`Failed to fetch ${categoryConfig.name}`);
      }
      
      // 避免請求過快
      if (i < categories.length - 1) {
        Utilities.sleep(1000);
      }
    }
    
    if (allAnnouncements.length === 0) {
      Logger.log('No announcements found');
      
      // 如果有舊的快取,先用舊的
      const oldCache = getCache(cacheKey);
      if (oldCache) {
        Logger.log('Using stale cache');
        return ContentService.createTextOutput(oldCache)
          .setMimeType(ContentService.MimeType.RSS);
      }
    }
    
    // 依日期排序 (最新的在前)
    allAnnouncements.sort((a, b) => b.pubDate - a.pubDate);
    
    // 限制總數量
    let limitedAnnouncements = allAnnouncements.slice(0, 50);
    
    // 如果需要擷取內文
    if (fetchContent) {
      Logger.log(`Fetching content for up to ${contentLimit} articles...`);
      limitedAnnouncements = batchFetchContent(limitedAnnouncements, contentLimit);
    }
    
    // 生成 RSS
    const rssFeed = generateRssFeed(limitedAnnouncements, categoryName);
    
    // 快取結果
    setCache(cacheKey, rssFeed);
    
    Logger.log(`Generated feed with ${limitedAnnouncements.length} items`);
    
    // 返回 RSS
    return ContentService.createTextOutput(rssFeed)
      .setMimeType(ContentService.MimeType.RSS);
      
  } catch (error) {
    Logger.log(`Error generating RSS: ${error.message}`);
    Logger.log(error.stack);
    
    return ContentService.createTextOutput(`Error: ${error.message}`)
      .setMimeType(ContentService.MimeType.TEXT);
  }
}

/**
 * 測試函數
 */
function testAllCategories() {
  Logger.log('=== 測試所有分類 ===\n');
  
  Object.keys(CATEGORIES).forEach(key => {
    const cat = CATEGORIES[key];
    Logger.log(`\n--- ${cat.name} ---`);
    Logger.log(`URL: ${cat.url}`);
    
    const html = fetchHtml(cat.url);
    
    if (html) {
      const announcements = parseAnnouncements(html, cat);
      Logger.log(`找到 ${announcements.length} 筆公告`);
      
      if (announcements.length > 0) {
        Logger.log('前3筆:');
        announcements.slice(0, 3).forEach((item, i) => {
          Logger.log(`${i+1}. ${item.title}`);
          Logger.log(`   ${item.link}`);
          Logger.log(`   ${item.pubDate.toLocaleDateString('zh-TW')}`);
        });
      }
    } else {
      Logger.log('❌ 無法取得資料');
    }
  });
  
  Logger.log('\n=== 測試完成 ===');
}

/**
 * 預熱快取 (可設定為定時觸發器)
 */
function warmCache() {
  Logger.log('=== 預熱快取 ===');
  
  // 預熱各個單一分類
  Object.keys(CATEGORIES).forEach(key => {
    try {
      const cat = CATEGORIES[key];
      Logger.log(`Warming ${cat.name}...`);
      
      const html = fetchHtml(cat.url);
      if (html) {
        const announcements = parseAnnouncements(html, cat);
        const feed = generateRssFeed(announcements.slice(0, 20), cat.name);
        setCache(`feed_${key}_false`, feed);
        Logger.log(`✓ Cached ${cat.name}`);
      }
      
      // 避免請求過快
      Utilities.sleep(2000);
      
    } catch (error) {
      Logger.log(`✗ Error warming ${key}: ${error.message}`);
    }
  });
  
  // 預熱「全部」分類
  try {
    Logger.log('Warming all categories combined...');
    
    let allAnnouncements = [];
    
    Object.keys(CATEGORIES).forEach(key => {
      const cat = CATEGORIES[key];
      const html = fetchHtml(cat.url);
      
      if (html) {
        const announcements = parseAnnouncements(html, cat);
        allAnnouncements = allAnnouncements.concat(announcements);
      }
      
      Utilities.sleep(1000);
    });
    
    // 排序
    allAnnouncements.sort((a, b) => b.pubDate - a.pubDate);
    
    const feed = generateRssFeed(allAnnouncements.slice(0, 50), '所有公告');
    setCache('feed_all_false', feed);
    Logger.log('✓ Cached all categories');
    
  } catch (error) {
    Logger.log(`✗ Error warming all categories: ${error.message}`);
  }
  
  Logger.log('=== 快取預熱完成 ===');
}
