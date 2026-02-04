/**
 * 永平高中公告 RSS Feed 生成器
 * 將學校網站的各類公告轉換為標準 RSS 2.0 格式
 */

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

/**
 * 取得 HTML 內容
 */
function fetchHtml(url) {
  try {
    const response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      followRedirects: true
    });
    
    if (response.getResponseCode() === 200) {
      return response.getContentText();
    }
    
    Logger.log(`HTTP Error: ${response.getResponseCode()} for URL: ${url}`);
    return null;
  } catch (error) {
    Logger.log(`Fetch error for ${url}: ${error.message}`);
    return null;
  }
}

/**
 * 解析公告列表
 */
function parseAnnouncements(html, category) {
  const announcements = [];
  
  if (!html) return announcements;
  
  try {
    // 解析表格或列表項目
    // 模式 1: 表格格式 <table>
    const tableRegex = /<tr[^>]*>[\s\S]*?<\/tr>/gi;
    const linkRegex = /<a[^>]*href=["']([^"']*?)["'][^>]*>([^<]+)<\/a>/gi;
    const dateRegex = /(\d{4})-(\d{2})-(\d{2})/;
    
    let matches = html.match(tableRegex);
    
    if (matches) {
      matches.forEach(row => {
        // 跳過表頭
        if (row.includes('<th') || row.includes('標題') || row.includes('發佈')) {
          return;
        }
        
        let link, title, url;
        const linkMatch = linkRegex.exec(row);
        
        if (linkMatch) {
          url = linkMatch[1];
          title = linkMatch[2].trim();
          
          // 確保是完整URL
          if (url && url.startsWith('/')) {
            url = 'https://www.yphs.ntpc.edu.tw' + url;
          }
          
          // 提取日期
          const dateMatch = row.match(dateRegex);
          const date = dateMatch ? new Date(dateMatch[0]) : new Date();
          
          // 提取發布單位
          let department = '';
          const deptRegex = /<td[^>]*>([^<]+)<\/td>/g;
          let deptMatches = [...row.matchAll(deptRegex)];
          if (deptMatches.length >= 2) {
            department = deptMatches[deptMatches.length - 1][1].trim();
          }
          
          announcements.push({
            title: title,
            link: url,
            pubDate: date,
            department: department,
            category: category.name
          });
        }
      });
    }
    
    // 模式 2: 直接連結列表
    if (announcements.length === 0) {
      const directLinkRegex = /<a[^>]*href=["']([^"']*p\/406[^"']*)["'][^>]*>([^<]+)<\/a>/gi;
      let match;
      
      while ((match = directLinkRegex.exec(html)) !== null) {
        let url = match[1];
        const title = match[2].trim();
        
        // 跳過非公告連結
        if (title.includes('更多') || title.includes('...')) {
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
          category: category.name
        });
      }
    }
    
  } catch (error) {
    Logger.log(`Parse error for ${category.name}: ${error.message}`);
  }
  
  return announcements;
}

/**
 * 生成 RSS Feed
 */
function generateRssFeed(announcements, categoryName) {
  const now = new Date().toUTCString();
  const channelTitle = `新北市立永平高級中學 - ${categoryName}`;
  const channelLink = 'https://www.yphs.ntpc.edu.tw/';
  const channelDescription = `永平高中${categoryName}的最新公告`;
  
  let rss = '<?xml version="1.0" encoding="UTF-8"?>\n';
  rss += '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n';
  rss += '  <channel>\n';
  rss += `    <title><![CDATA[${channelTitle}]]></title>\n`;
  rss += `    <link>${channelLink}</link>\n`;
  rss += `    <description><![CDATA[${channelDescription}]]></description>\n`;
  rss += `    <language>zh-TW</language>\n`;
  rss += `    <lastBuildDate>${now}</lastBuildDate>\n`;
  rss += `    <atom:link href="${ScriptApp.getService().getUrl()}" rel="self" type="application/rss+xml" />\n`;
  
  announcements.forEach(item => {
    rss += '    <item>\n';
    rss += `      <title><![CDATA[${item.title}]]></title>\n`;
    rss += `      <link>${item.link}</link>\n`;
    rss += `      <guid isPermaLink="true">${item.link}</guid>\n`;
    rss += `      <pubDate>${item.pubDate.toUTCString()}</pubDate>\n`;
    
    let description = item.title;
    if (item.department) {
      description += ` (發布單位: ${item.department})`;
    }
    
    rss += `      <description><![CDATA[${description}]]></description>\n`;
    rss += `      <category><![CDATA[${item.category}]]></category>\n`;
    rss += '    </item>\n';
  });
  
  rss += '  </channel>\n';
  rss += '</rss>';
  
  return rss;
}

/**
 * Web App GET 處理器
 */
function doGet(e) {
  const category = e.parameter.category || 'news';
  
  // 檢查類別是否存在
  if (!CATEGORIES[category]) {
    return ContentService.createTextOutput('Invalid category')
      .setMimeType(ContentService.MimeType.TEXT);
  }
  
  const categoryConfig = CATEGORIES[category];
  
  try {
    // 抓取頁面
    const html = fetchHtml(categoryConfig.url);
    
    if (!html) {
      return ContentService.createTextOutput('Failed to fetch data')
        .setMimeType(ContentService.MimeType.TEXT);
    }
    
    // 解析公告
    const announcements = parseAnnouncements(html, categoryConfig);
    
    // 限制數量(最多20筆)
    const limitedAnnouncements = announcements.slice(0, 20);
    
    // 生成 RSS
    const rssFeed = generateRssFeed(limitedAnnouncements, categoryConfig.name);
    
    // 返回 RSS
    return ContentService.createTextOutput(rssFeed)
      .setMimeType(ContentService.MimeType.RSS);
      
  } catch (error) {
    Logger.log(`Error generating RSS: ${error.message}`);
    return ContentService.createTextOutput(`Error: ${error.message}`)
      .setMimeType(ContentService.MimeType.TEXT);
  }
}

/**
 * 測試函數 - 手動測試各個分類
 */
function testFeed() {
  Logger.log('=== 測試永平快訊 ===');
  const newsHtml = fetchHtml(CATEGORIES.news.url);
  const newsAnnouncements = parseAnnouncements(newsHtml, CATEGORIES.news);
  Logger.log(`找到 ${newsAnnouncements.length} 筆公告`);
  newsAnnouncements.slice(0, 3).forEach(item => {
    Logger.log(`- ${item.title}`);
  });
  
  Logger.log('\n=== 測試行政公告 ===');
  const adminHtml = fetchHtml(CATEGORIES.admin.url);
  const adminAnnouncements = parseAnnouncements(adminHtml, CATEGORIES.admin);
  Logger.log(`找到 ${adminAnnouncements.length} 筆公告`);
  adminAnnouncements.slice(0, 3).forEach(item => {
    Logger.log(`- ${item.title}`);
  });
}

/**
 * 生成使用說明頁面
 */
function doGetInfo() {
  const webAppUrl = ScriptApp.getService().getUrl();
  
  let html = '<html><head><meta charset="utf-8"><title>永平高中 RSS Feed</title>';
  html += '<style>body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;padding:20px;}';
  html += 'h1{color:#333;}code{background:#f4f4f4;padding:2px 6px;border-radius:3px;}';
  html += '.category{margin:20px 0;padding:15px;background:#f9f9f9;border-left:4px solid #4CAF50;}';
  html += '</style></head><body>';
  html += '<h1>📰 永平高中公告 RSS Feed</h1>';
  html += '<p>此服務提供永平高中各類公告的即時 RSS feed</p>';
  html += '<h2>可用的 Feed 分類:</h2>';
  
  Object.keys(CATEGORIES).forEach(key => {
    const cat = CATEGORIES[key];
    const feedUrl = `${webAppUrl}?category=${key}`;
    html += `<div class="category">`;
    html += `<h3>${cat.name}</h3>`;
    html += `<p><strong>Feed URL:</strong> <code>${feedUrl}</code></p>`;
    html += `<p><a href="${feedUrl}" target="_blank">開啟 Feed</a></p>`;
    html += `</div>`;
  });
  
  html += '<h2>使用方式:</h2>';
  html += '<ol>';
  html += '<li>複製上方的 Feed URL</li>';
  html += '<li>在你的 RSS 閱讀器中新增訂閱</li>';
  html += '<li>貼上 Feed URL</li>';
  html += '</ol>';
  html += '<p><small>更新時間: ' + new Date().toLocaleString('zh-TW') + '</small></p>';
  html += '</body></html>';
  
  return ContentService.createTextOutput(html)
    .setMimeType(ContentService.MimeType.HTML);
}
