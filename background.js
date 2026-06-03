chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'capturePage') {
    handleCapture(request.pageNum, sender.tab.id);
    sendResponse({ status: 'ok' });
  }
  return true;
});

async function handleCapture(pageNum, tabId) {
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });
    if (!dataUrl) throw new Error('Capture returned empty data');
    const paddedNum = String(pageNum).padStart(3, '0');
    const filename = `picturesbook/page_${paddedNum}.png`;
    await chrome.downloads.download({ url: dataUrl, filename, saveAs: false });
    console.log(`Captured page ${pageNum}`);
  } catch (e) {
    console.error('Capture failed', e);
  }
}