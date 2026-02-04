# 🔧 技術實現詳解

## 📋 目錄

1. [網頁抓取與解析](#1-網頁抓取與解析)
2. [多類別合併](#2-多類別合併)
3. [內文擷取](#3-內文擷取)
4. [RSS Feed 生成](#4-rss-feed-生成)
5. [快取機制](#5-快取機制)
6. [錯誤處理與重試](#6-錯誤處理與重試)
7. [效能優化](#7-效能優化)

---

## 1. 網頁抓取與解析

### 1.1 抓取網頁內容

**使用的 API:**
```javascript
UrlFetchApp.fetch(url, options)
```

**實現方法:**
```javascript
function fetchHtml(url, retries = MAX_RETRIES) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = UrlFetchApp.fetch(url, {
        muteHttpExceptions: true,  // 不拋出 HTTP 錯誤
        followRedirects: true,      // 自動跟隨重定向
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; YPHS-RSS-Bot/1.0)'
        }
      });
      
      if (response.getResponseCode() === 200) {
        return response.getContentText();  // 返回 HTML 文本
      }
      
      // 如果是 4xx 錯誤，不重試
      if (responseCode >= 400 && responseCode < 500) {
        break;
      }
      
      // 等待後重試 (指數退避)
      if (attempt < retries) {
        Utilities.sleep(1000 * Math.pow(2, attempt - 1));
      }
      
    } catch (error) {
      // 捕獲網路錯誤，重試
      if (attempt < retries) {
        Utilities.sleep(1000 * Math.pow(2, attempt - 1));
      }
    }
  }
  
  return null;
}
```

**技術要點:**

1. **指數退避 (Exponential Backoff)**
   ```
   第 1 次失敗: 等待 1 秒 (2^0)
   第 2 次失敗: 等待 2 秒 (2^1)
   第 3 次失敗: 等待 4 秒 (2^2)
   ```
   這樣可以避免在網站暫時不穩定時過度請求

2. **User-Agent 設定**
   - 識別為合法的機器人
   - 避免被誤判為惡意爬蟲

3. **HTTP 狀態碼處理**
   - 2xx: 成功
   - 4xx: 客戶端錯誤，不重試
   - 5xx: 伺服器錯誤，重試

---

### 1.2 解析 HTML 提取公告

**挑戰:** 學校網站沒有提供 API，必須解析 HTML

**實現方法:**

```javascript
function parseAnnouncements(html, category) {
  const announcements = [];
  
  // 方法 1: 解析表格格式
  // <table> -> <tr> -> <td> 中的連結
  const tableRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  
  while ((matches = tableRegex.exec(html)) !== null) {
    const row = matches[1];
    
    // 跳過表頭
    if (row.includes('<th') || row.includes('標題')) {
      continue;
    }
    
    // 提取連結和標題
    const linkRegex = /<a[^>]*href=["']([^"']*?)["'][^>]*>([\s\S]*?)<\/a>/i;
    const linkMatch = linkRegex.exec(row);
    
    if (linkMatch) {
      const url = linkMatch[1];
      const title = linkMatch[2].replace(/<[^>]+>/g, '').trim();
      
      // 提取日期
      const dateRegex = /(\d{4})-(\d{2})-(\d{2})/;
      const dateMatch = row.match(dateRegex);
      const pubDate = dateMatch ? new Date(dateMatch[0]) : new Date();
      
      // 提取發布單位
      const tdRegex = /<td[^>]*>([^<]+)<\/td>/g;
      let tdMatches = [...row.matchAll(tdRegex)];
      const department = tdMatches.length >= 2 
        ? tdMatches[tdMatches.length - 1][1].trim() 
        : '';
      
      announcements.push({
        title: title,
        link: url.startsWith('/') ? 'https://www.yphs.ntpc.edu.tw' + url : url,
        pubDate: pubDate,
        department: department,
        category: category.name,
        guid: url
      });
    }
  }
  
  return announcements;
}
```

**技術要點:**

1. **正則表達式 (Regex)**
   - `/<tr[^>]*>/`: 匹配 table row 開始標籤
   - `[\s\S]*?`: 非貪婪匹配任意字元 (包括換行)
   - `/gi`: 全局 + 不區分大小寫

2. **HTML 清理**
   - `replace(/<[^>]+>/g, '')`: 移除所有 HTML 標籤
   - `.trim()`: 移除前後空白

3. **URL 正規化**
   - 相對路徑 (`/p/406-...`) → 完整 URL
   - 使用 `startsWith('/')` 判斷

4. **容錯處理**
   - 日期解析失敗 → 使用當前時間
   - 無發布單位 → 空字串

---

## 2. 多類別合併

### 2.1 參數解析

**挑戰:** 支援多種格式
- 單一: `?category=news`
- 多個: `?category=news,admin,honors`
- 全部: `?category=all`

**實現方法:**

```javascript
function doGet(e) {
  const categoryParam = e.parameter.category || 'news';
  
  let categories = [];
  
  if (categoryParam === 'all') {
    // 全部分類
    categories = Object.keys(CATEGORIES);
  } else if (categoryParam.includes(',')) {
    // 多個分類 (逗號分隔)
    categories = categoryParam.split(',').map(c => c.trim());
    
    // 驗證每個分類都存在
    const invalidCategories = categories.filter(c => !CATEGORIES[c]);
    if (invalidCategories.length > 0) {
      return ContentService.createTextOutput(
        `Invalid categories: ${invalidCategories.join(', ')}`
      );
    }
  } else {
    // 單一分類
    if (!CATEGORIES[categoryParam]) {
      return ContentService.createTextOutput('Invalid category');
    }
    categories = [categoryParam];
  }
  
  // ... 繼續處理
}
```

**技術要點:**

1. **字串處理**
   - `split(',')`: 按逗號分割
   - `map(c => c.trim())`: 移除每個分類的空白

2. **驗證邏輯**
   - `filter()`: 過濾出不存在的分類
   - 提前返回錯誤訊息

---

### 2.2 合併公告

**挑戰:** 從多個分類抓取公告並合併

**實現方法:**

```javascript
let allAnnouncements = [];

for (let i = 0; i < categories.length; i++) {
  const catKey = categories[i];
  const categoryConfig = CATEGORIES[catKey];
  
  Logger.log(`Fetching ${categoryConfig.name}...`);
  
  const html = fetchHtml(categoryConfig.url);
  
  if (html) {
    const announcements = parseAnnouncements(html, categoryConfig);
    allAnnouncements = allAnnouncements.concat(announcements);
  }
  
  // 避免請求過快
  if (i < categories.length - 1) {
    Utilities.sleep(1000);  // 等待 1 秒
  }
}

// 依日期排序 (最新的在前)
allAnnouncements.sort((a, b) => b.pubDate - a.pubDate);

// 限制總數量
const limitedAnnouncements = allAnnouncements.slice(0, 50);
```

**技術要點:**

1. **陣列合併**
   - `concat()`: 合併陣列
   - 或使用 `push(...announcements)` 展開運算子

2. **排序**
   - `sort()`: 排序函數
   - `b.pubDate - a.pubDate`: 降序 (新→舊)
   - 日期相減會自動轉換為毫秒數

3. **限流 (Rate Limiting)**
   - `Utilities.sleep(1000)`: 每個請求間隔 1 秒
   - 避免對學校網站造成過大負載

---

## 3. 內文擷取

### 3.1 抓取文章頁面

**挑戰:** 從列表頁的連結進入文章頁面抓取內容

**實現方法:**

```javascript
function fetchArticleContent(url) {
  // 檢查快取
  const cacheKey = `content_${Utilities.base64Encode(url)}`;
  const cached = getCache(cacheKey);
  if (cached) {
    return cached;
  }
  
  const html = fetchHtml(url);
  if (!html) return null;
  
  // 解析內文 (多種策略)
  let content = '';
  
  // 策略 1: 尋找特定 class 的 div
  let match = /<div[^>]*class=["'][^"']*ptbox[^"']*["'][^>]*>([\s\S]*?)<\/div>/i.exec(html);
  
  if (match) {
    content = match[1];
  } else {
    // 策略 2: 尋找 id="content"
    match = /<div[^>]*id=["']content["'][^>]*>([\s\S]*?)<\/div>/i.exec(html);
    if (match) content = match[1];
  }
  
  if (!content) {
    // 策略 3: 尋找主要內容區域
    match = /id=["']start-C["'][^>]*>([\s\S]*?)(?=<div|<footer|$)/i.exec(html);
    if (match) content = match[1];
  }
  
  if (content) {
    // 清理 HTML
    content = cleanHtmlContent(content);
    
    // 限制長度
    if (content.length > 2000) {
      content = content.substring(0, 2000) + '...';
    }
    
    // 快取結果 (2 小時)
    setCache(cacheKey, content, 7200);
    
    return content;
  }
  
  return null;
}
```

**技術要點:**

1. **多策略解析**
   - 嘗試多種 HTML 結構模式
   - 從最具體到最通用
   - 提高成功率

2. **Base64 編碼**
   - `Utilities.base64Encode(url)`: URL 轉為安全的快取鍵
   - 避免特殊字元問題

3. **長度限制**
   - 避免 RSS Feed 過大
   - 2000 字約為合理閱讀長度

---

### 3.2 清理 HTML 內容

**挑戰:** HTML 內容包含太多無用標籤和樣式

**實現方法:**

```javascript
function cleanHtmlContent(html) {
  if (!html) return '';
  
  // 1. 移除 script 和 style 標籤
  html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');
  
  // 2. 移除 HTML 註解
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  
  // 3. 移除多餘空白
  html = html.replace(/\s+/g, ' ');
  html = html.replace(/>\s+</g, '><');
  
  // 4. 保留基本格式標籤，移除屬性
  html = html.replace(/<(\w+)[^>]*>/gi, function(match, tag) {
    const allowedTags = ['p', 'br', 'div', 'strong', 'b', 'em', 'i', 'a', 'ul', 'ol', 'li'];
    
    if (allowedTags.includes(tag.toLowerCase())) {
      // 特殊處理 <a> 標籤，保留 href
      if (tag.toLowerCase() === 'a') {
        const hrefMatch = match.match(/href=["']([^"']*)["']/i);
        if (hrefMatch) {
          return `<${tag} href="${hrefMatch[1]}">`;
        }
      }
      return `<${tag}>`;
    }
    return '';  // 移除不允許的標籤
  });
  
  // 5. 清理空標籤
  html = html.replace(/<(\w+)><\/\1>/gi, '');
  
  // 6. 轉換換行
  html = html.replace(/<br\s*\/?>/gi, '\n');
  html = html.replace(/<\/p>/gi, '\n\n');
  html = html.replace(/<p>/gi, '');
  
  return html.trim();
}
```

**技術要點:**

1. **白名單策略**
   - 只保留安全的 HTML 標籤
   - 防止 XSS 攻擊

2. **屬性清理**
   - 移除所有屬性 (除了 `<a href>`)
   - 減少 HTML 大小

3. **格式保留**
   - 保留 `<br>` 和 `<p>` 的換行效果
   - 轉換為純文字換行

---

### 3.3 批次擷取

**挑戰:** 一次擷取多篇文章會很慢

**實現方法:**

```javascript
function batchFetchContent(announcements, maxFetch = 10) {
  let fetchedCount = 0;
  
  announcements.forEach(item => {
    if (fetchedCount >= maxFetch) {
      return;  // 達到上限，停止
    }
    
    if (!item.content) {
      const content = fetchArticleContent(item.link);
      if (content) {
        item.content = content;
        fetchedCount++;
        
        // 避免請求過快
        if (fetchedCount < maxFetch) {
          Utilities.sleep(500);  // 0.5 秒間隔
        }
      }
    }
  });
  
  Logger.log(`Fetched content for ${fetchedCount} articles`);
  return announcements;
}
```

**技術要點:**

1. **限制數量**
   - `maxFetch` 參數控制上限
   - 避免執行超時 (30 秒限制)

2. **就地修改**
   - 直接在 `item.content` 加入內容
   - 不需要複製整個陣列

3. **計數器**
   - 追蹤成功擷取的數量
   - 用於記錄和除錯

---

## 4. RSS Feed 生成

### 4.1 XML 結構

**RSS 2.0 格式:**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>頻道標題</title>
    <link>網站連結</link>
    <description>頻道描述</description>
    <item>
      <title>文章標題</title>
      <link>文章連結</link>
      <guid>唯一識別碼</guid>
      <pubDate>發布日期</pubDate>
      <description>文章內容</description>
      <category>分類</category>
    </item>
  </channel>
</rss>
```

**實現方法:**

```javascript
function generateRssFeed(announcements, categoryName) {
  const now = new Date().toUTCString();
  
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
  rss += '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n';
  rss += '  <channel>\n';
  rss += `    <title><![CDATA[新北市立永平高級中學 - ${categoryName}]]></title>\n`;
  rss += `    <link>https://www.yphs.ntpc.edu.tw/</link>\n`;
  rss += `    <description><![CDATA[永平高中${categoryName}的最新公告]]></description>\n`;
  rss += `    <language>zh-TW</language>\n`;
  rss += `    <lastBuildDate>${now}</lastBuildDate>\n`;
  
  // 排序
  announcements.sort((a, b) => b.pubDate - a.pubDate);
  
  announcements.forEach(item => {
    rss += '    <item>\n';
    rss += `      <title><![CDATA[${item.title}]]></title>\n`;
    rss += `      <link>${escapeXml(item.link)}</link>\n`;
    rss += `      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>\n`;
    rss += `      <pubDate>${item.pubDate.toUTCString()}</pubDate>\n`;
    
    // 組合描述
    let description = '';
    if (item.content) {
      // 有內文
      description = item.content;
      if (item.department) {
        description = `<p><strong>發布單位:</strong> ${item.department}</p><hr/>${description}`;
      }
    } else {
      // 無內文
      description = item.title;
      if (item.department) {
        description += `\n\n發布單位: ${item.department}`;
      }
    }
    
    rss += `      <description><![CDATA[${description}]]></description>\n`;
    rss += `      <category><![CDATA[${item.category}]]></category>\n`;
    rss += '    </item>\n';
  });
  
  rss += '  </channel>\n';
  rss += '</rss>';
  
  return rss;
}
```

**技術要點:**

1. **CDATA 區段**
   - `<![CDATA[...]]>`: 不需要轉義特殊字元
   - 用於標題、描述等可能包含特殊字元的內容

2. **XML 轉義**
   - 對 URL 等需要轉義的內容使用 `escapeXml()`
   - 避免 XML 解析錯誤

3. **日期格式**
   - `.toUTCString()`: 轉為 RFC 822 格式
   - 例如: `Mon, 04 Feb 2026 12:30:00 GMT`

4. **GUID**
   - 使用 URL 作為唯一識別碼
   - `isPermaLink="true"` 表示這是永久連結

---

## 5. 快取機制

### 5.1 Google Apps Script 快取 API

**可用的快取層級:**
- `CacheService.getUserCache()`: 單一使用者
- `CacheService.getScriptCache()`: 整個腳本 (推薦)
- `CacheService.getDocumentCache()`: 文件層級

**實現方法:**

```javascript
const CACHE_DURATION = 1800;  // 30 分鐘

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
```

**技術要點:**

1. **快取鍵設計**
   ```javascript
   // Feed 快取
   const cacheKey = `feed_${category}_${fetchContent}`;
   // 例如: feed_news_true, feed_all_false
   
   // 內文快取
   const cacheKey = `content_${Utilities.base64Encode(url)}`;
   ```

2. **快取時間策略**
   - Feed: 30 分鐘 (頻繁更新)
   - 內文: 2 小時 (較少變動)

3. **錯誤處理**
   - 快取失敗不影響主流程
   - 使用 try-catch 捕獲錯誤

---

### 5.2 預熱快取

**挑戰:** 第一個使用者訪問時會比較慢

**解決方案:** 使用定時觸發器預先生成快取

```javascript
function warmCache() {
  Logger.log('=== 預熱快取 ===');
  
  // 預熱各個單一分類
  Object.keys(CATEGORIES).forEach(key => {
    try {
      const cat = CATEGORIES[key];
      const html = fetchHtml(cat.url);
      
      if (html) {
        const announcements = parseAnnouncements(html, cat);
        const feed = generateRssFeed(announcements.slice(0, 20), cat.name);
        setCache(`feed_${key}_false`, feed);
        Logger.log(`✓ Cached ${cat.name}`);
      }
      
      Utilities.sleep(2000);  // 等待 2 秒
      
    } catch (error) {
      Logger.log(`✗ Error: ${error.message}`);
    }
  });
  
  // 預熱「全部」分類
  // ... (合併所有分類的邏輯)
  
  Logger.log('=== 快取預熱完成 ===');
}
```

**設定觸發器:**
1. Apps Script 編輯器 → 觸發條件
2. 新增觸發條件
3. 選擇函式: `warmCache`
4. 事件來源: 時間驅動
5. 類型: 小時計時器
6. 時間間隔: 每 1-2 小時

---

## 6. 錯誤處理與重試

### 6.1 重試機制

**指數退避策略:**

```javascript
function fetchHtml(url, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = UrlFetchApp.fetch(url, options);
      
      if (response.getResponseCode() === 200) {
        return response.getContentText();
      }
      
      // 錯誤分類
      const code = response.getResponseCode();
      if (code >= 400 && code < 500) {
        // 4xx: 客戶端錯誤，不重試
        Logger.log(`Client error ${code}, not retrying`);
        break;
      }
      
      // 5xx: 伺服器錯誤，重試
      Logger.log(`Server error ${code}, retrying...`);
      
    } catch (error) {
      Logger.log(`Attempt ${attempt} failed: ${error.message}`);
    }
    
    // 指數退避
    if (attempt < retries) {
      const waitTime = 1000 * Math.pow(2, attempt - 1);
      Logger.log(`Waiting ${waitTime}ms before retry...`);
      Utilities.sleep(waitTime);
    }
  }
  
  return null;
}
```

**等待時間計算:**
```
第 1 次: 1000 * 2^0 = 1000ms (1 秒)
第 2 次: 1000 * 2^1 = 2000ms (2 秒)
第 3 次: 1000 * 2^2 = 4000ms (4 秒)
```

---

### 6.2 降級策略

**使用舊快取作為後備:**

```javascript
const html = fetchHtml(categoryConfig.url);

if (!html) {
  Logger.log(`Failed to fetch ${categoryConfig.name}`);
  
  // 嘗試使用舊快取
  const oldCache = getCache(cacheKey);
  if (oldCache) {
    Logger.log('Using stale cache as fallback');
    return ContentService.createTextOutput(oldCache)
      .setMimeType(ContentService.MimeType.RSS);
  }
  
  // 真的沒辦法了
  return ContentService.createTextOutput('Failed to fetch data')
    .setMimeType(ContentService.MimeType.TEXT);
}
```

---

### 6.3 記錄與監控

**詳細的日誌記錄:**

```javascript
Logger.log(`Fetching ${url} (attempt ${attempt}/${retries})`);
Logger.log(`Success: ${url}`);
Logger.log(`HTTP ${responseCode} for ${url}`);
Logger.log(`Parsed ${announcements.length} announcements`);
Logger.log(`Generated feed with ${items.length} items`);
```

**訪問統計:**

```javascript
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
```

**查看統計:**
```
訪問 URL: ?category=stats
返回 JSON 格式的統計資訊
```

---

## 7. 效能優化

### 7.1 請求限流

**避免請求過快:**

```javascript
// 在迴圈中加入延遲
for (let i = 0; i < categories.length; i++) {
  // ... 處理邏輯
  
  if (i < categories.length - 1) {
    Utilities.sleep(1000);  // 每個請求間隔 1 秒
  }
}
```

---

### 7.2 內容截斷

**限制內文長度:**

```javascript
if (content.length > 2000) {
  content = content.substring(0, 2000) + '...';
}
```

**限制公告數量:**

```javascript
const limitedAnnouncements = allAnnouncements.slice(0, 50);
```

---

### 7.3 並行處理 (不推薦)

**為什麼不用並行?**

Google Apps Script 不支援真正的多線程:
- 沒有 `Promise.all()`
- 沒有 `async/await`
- 只能循序執行

**替代方案:**
- 使用快取減少重複請求
- 設定定時觸發器預先生成內容

---

## 8. 安全性考量

### 8.1 輸入驗證

**驗證分類參數:**

```javascript
const validCategories = Object.keys(CATEGORIES);
const requestedCategories = categoryParam.split(',');

const invalid = requestedCategories.filter(c => !validCategories.includes(c));
if (invalid.length > 0) {
  return ContentService.createTextOutput(`Invalid: ${invalid.join(',')}`);
}
```

---

### 8.2 輸出清理

**防止 XSS:**

```javascript
// XML 轉義
function escapeXml(unsafe) {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// HTML 清理 (白名單)
const allowedTags = ['p', 'br', 'div', 'strong', 'em', 'a'];
```

---

### 8.3 速率限制

**快取鍵的設計避免濫用:**

```javascript
// 每個參數組合有獨立的快取
const cacheKey = `feed_${category}_${content}`;

// 快取時間限制請求頻率
setCache(key, value, 1800);  // 30 分鐘
```

---

## 9. 技術限制

### 9.1 Google Apps Script 限制

| 限制項目 | 免費版 | 工作空間版 |
|---------|--------|-----------|
| 執行時間 | 30 秒 | 6 分鐘 |
| 每日執行時間 | 90 分鐘 | 1200 分鐘 |
| URL Fetch 呼叫 | 20,000/天 | 100,000/天 |
| 快取大小 | 100KB/項目 | 100KB/項目 |

---

### 9.2 實際測試結果

**執行時間 (參考值):**

| 操作 | 時間 |
|------|------|
| 單一分類 (不含內文) | 2-3 秒 |
| 單一分類 (含 10 篇內文) | 15-20 秒 |
| 3 個分類合併 (不含內文) | 5-8 秒 |
| 3 個分類 (含 5 篇內文) | 20-25 秒 |
| 所有分類 (不含內文) | 10-15 秒 |

**建議:**
- 單次執行不超過 25 秒
- 含內文時 `contentLimit <= 10`
- 多類別含內文時更保守

---

## 10. 偵錯技巧

### 10.1 查看執行記錄

```javascript
// 在 Apps Script 編輯器
// 執行 → 執行記錄

Logger.log('Debug info');
Logger.log(JSON.stringify(object, null, 2));
```

---

### 10.2 測試函數

```javascript
// 單元測試
function testSingleCategory() {
  const html = fetchHtml(CATEGORIES.news.url);
  const announcements = parseAnnouncements(html, CATEGORIES.news);
  Logger.log(`Found ${announcements.length} items`);
}

// 在編輯器中執行 testSingleCategory
```

---

### 10.3 錯誤追蹤

```javascript
try {
  // 可能出錯的代碼
} catch (error) {
  Logger.log(`Error: ${error.message}`);
  Logger.log(error.stack);  // 堆疊追蹤
}
```

---

## 總結

### 核心技術棧

1. **網頁抓取:** UrlFetchApp
2. **HTML 解析:** 正則表達式
3. **資料處理:** 原生 JavaScript
4. **快取:** CacheService
5. **儲存:** PropertiesService
6. **輸出:** ContentService

### 關鍵技術點

1. ✅ 指數退避重試
2. ✅ 多策略 HTML 解析
3. ✅ 智慧快取機制
4. ✅ 批次處理與限流
5. ✅ 降級策略
6. ✅ 詳細日誌記錄

### 可改進的地方

1. 使用 XML 解析器 (如果有的話)
2. 實作更複雜的 HTML 解析
3. 支援更多的內文格式
4. 加入更多的錯誤恢復策略
5. 實作配額管理系統

---

**完整程式碼:** [yphs_rss_advanced.gs](yphs_rss_advanced.gs)
