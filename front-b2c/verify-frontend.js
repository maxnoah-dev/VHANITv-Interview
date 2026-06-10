const { chromium } = require('playwright');
const path = require('path');

async function verifyFrontend() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const results = [];
  const consoleErrors = [];

  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push({ url: page.url(), message: msg.text() });
    }
  });

  page.on('pageerror', error => {
    consoleErrors.push({ url: page.url(), message: `PageError: ${error.message}` });
  });

  const pages = [
    { url: 'http://localhost:4200', name: 'Home' },
    { url: 'http://localhost:4200/products', name: 'Products' },
    { url: 'http://localhost:4200/cart', name: 'Cart' },
    { url: 'http://localhost:4200/orders', name: 'Orders' }
  ];

  for (const p of pages) {
    try {
      console.log(`\n--- Testing: ${p.name} (${p.url}) ---`);
      await page.goto(p.url, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(1000);

      const title = await page.title();
      const screenshotPath = path.join(__dirname, `screenshot-${p.name.toLowerCase()}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });

      const bodyText = await page.textContent('body');
      const hasContent = bodyText && bodyText.trim().length > 0;

      results.push({
        name: p.name,
        url: p.url,
        status: 'SUCCESS',
        title: title,
        hasContent: hasContent,
        screenshot: screenshotPath
      });

      console.log(`  Status: SUCCESS`);
      console.log(`  Title: ${title}`);
      console.log(`  Has Content: ${hasContent}`);
      console.log(`  Screenshot: ${screenshotPath}`);

    } catch (error) {
      results.push({
        name: p.name,
        url: p.url,
        status: 'FAILED',
        error: error.message
      });
      console.log(`  Status: FAILED`);
      console.log(`  Error: ${error.message}`);
    }
  }

  await browser.close();

  console.log('\n\n========== SUMMARY ==========\n');

  const successCount = results.filter(r => r.status === 'SUCCESS').length;
  console.log(`Pages Tested: ${results.length}`);
  console.log(`Successful: ${successCount}`);
  console.log(`Failed: ${results.length - successCount}`);

  console.log('\n--- Console Errors (ERROR level only) ---');
  if (consoleErrors.length === 0) {
    console.log('No console errors detected!');
  } else {
    consoleErrors.forEach((err, i) => {
      console.log(`${i + 1}. [${err.url}] ${err.message}`);
    });
  }

  console.log('\n--- Page Results ---');
  results.forEach(r => {
    console.log(`  ${r.name}: ${r.status}${r.title ? ` (Title: "${r.title}")` : ''}`);
  });

  return { results, consoleErrors };
}

verifyFrontend().catch(console.error);
