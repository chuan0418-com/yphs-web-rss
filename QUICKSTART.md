# ⚡ 快速入門指南

## 🎯 5 分鐘完成設定!

### 步驟 1: 選擇版本

**第一次使用?** → 選擇 `yphs_rss.gs` (基礎版)  
**要分享給其他人?** → 選擇 `yphs_rss_advanced.gs` (進階版)

不確定? 看這裡 → [VERSION_COMPARISON.md](VERSION_COMPARISON.md)

---

### 步驟 2: 建立專案

1. 前往 https://script.google.com/
2. 點擊「新專案」
3. 專案命名:「永平高中RSS」

---

### 步驟 3: 貼上程式碼

1. 刪除預設的 `function myFunction() {}`
2. 開啟你選擇的 `.gs` 檔案
3. 複製全部內容
4. 貼到 Apps Script 編輯器
5. 按 Ctrl+S (或 ⌘+S) 儲存

---

### 步驟 4: 部署

1. 點擊「部署」→「新增部署作業」
2. 類型: 選「網路應用程式」⚙️
3. 設定:
   ```
   說明: 永平高中 RSS Feed
   執行身分: 我
   存取權: 任何人
   ```
4. 點擊「部署」
5. **授權應用程式** (第一次需要)
   - 點擊「檢閱權限」
   - 選擇你的 Google 帳號
   - 點擊「進階」
   - 點擊「前往『永平高中RSS』(不安全)」
   - 點擊「允許」
6. **複製「網路應用程式 URL」** 📋

---

### 步驟 5: 測試

把 URL 貼到瀏覽器,加上 `?category=news`:

```
https://script.google.com/macros/s/你的ID/exec?category=news
```

看到 XML 內容 → ✅ 成功!

---

### 步驟 6: 訂閱

#### 方法 A: 使用 RSS 閱讀器 App

1. 下載 RSS 閱讀器 (推薦: Feedly, Inoreader)
2. 新增訂閱
3. 貼上你的 Feed URL
4. 完成!

#### 方法 B: 使用瀏覽器擴充功能

1. 安裝 RSS 擴充功能 (如: RSS Feed Reader)
2. 點擊擴充功能圖示
3. 新增 Feed
4. 貼上 URL

---

## 📱 各分類的 Feed URL

把 `YOUR_URL` 替換成你的網路應用程式 URL:

```
永平快訊:     YOUR_URL?category=news
行政公告:     YOUR_URL?category=admin
榮譽榜:       YOUR_URL?category=honors
學生活動區:   YOUR_URL?category=activities
教師進修:     YOUR_URL?category=training
人事室公告:   YOUR_URL?category=personnel
```

---

## 🔧 常見問題

### Q: 顯示「授權錯誤」?
A: 重新執行步驟 4,確認有完成授權流程

### Q: Feed 是空的?
A: 
1. 檢查 URL 格式是否正確
2. 確認有加 `?category=news`
3. 在 Apps Script 執行 `testFeed()` 函數看記錄

### Q: 如何分享給其他人?
A: 直接把 Feed URL 傳給他們就可以了!

### Q: 想修改程式碼後更新?
A:
1. 修改程式碼
2. 儲存
3. 部署 → 管理部署作業
4. 點擊編輯圖示 ✏️
5. 版本: 新版本
6. 部署

---

## 📚 詳細說明

- 完整教學: [README.md](README.md)
- 版本比較: [VERSION_COMPARISON.md](VERSION_COMPARISON.md)
- 基礎版程式碼: [yphs_rss.gs](yphs_rss.gs)
- 進階版程式碼: [yphs_rss_advanced.gs](yphs_rss_advanced.gs)

---

## 💪 下一步

**基礎版使用者:**
- ✅ 開始訂閱
- ✅ 分享給朋友
- ✅ 需要時升級到進階版

**進階版使用者:**
- ✅ 設定定時觸發器 (warmCache)
- ✅ 查看使用統計
- ✅ 自訂快取時間

---

## 🆘 需要幫助?

1. 先看 [README.md](README.md) 的常見問題
2. 檢查 Apps Script 的「執行記錄」
3. 執行測試函數看輸出
4. 確認學校網站可正常訪問

---

**恭喜完成設定! 🎉**

現在你可以透過 RSS 閱讀器隨時掌握學校最新公告了!
