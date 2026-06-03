document.addEventListener('DOMContentLoaded', () => {
    const startBtn = document.getElementById('start');
    const stopBtn = document.getElementById('stop');
    const modeSelect = document.getElementById('mode');
    const statusDiv = document.getElementById('status');

    if (modeSelect) {
        modeSelect.addEventListener('change', (e) => {
            const val = e.target.value;
            const dirField = document.getElementById('dir-field');
            const selField = document.getElementById('selector-field');
            if (dirField) dirField.style.display = val === 'scroll' ? 'block' : 'none';
            if (selField) selField.style.display = val === 'click' ? 'block' : 'none';
        });
    }

    async function sendMessage(msg) {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return;
        return new Promise(resolve => {
            chrome.tabs.sendMessage(tab.id, msg, (res) => {
                if (chrome.runtime.lastError) {
                    chrome.scripting.executeScript({
                        target: { tabId: tab.id },
                        files: ['content.js']
                    }, () => chrome.tabs.sendMessage(tab.id, msg, resolve));
                } else resolve(res);
            });
        });
    }

    if (startBtn) {
        startBtn.addEventListener('click', async () => {
            const modeEl = document.getElementById('mode');
            const dirEl = document.getElementById('direction');
            const selEl = document.getElementById('selector');
            const intEl = document.getElementById('interval');
            const maxEl = document.getElementById('maxPages');

            const config = {
                mode: modeEl ? modeEl.value : 'scroll',
                direction: dirEl ? dirEl.value : 'vertical',
                selector: selEl ? selEl.value : '',
                interval: parseInt(intEl ? intEl.value : '2000'),
                maxPages: parseInt(maxEl ? maxEl.value : '100'),
                currentPage: 1
            };
            await sendMessage({ action: 'initialize', config });
            await sendMessage({ action: 'run' });
            if (statusDiv) statusDiv.innerText = 'Capturing...';
        });
    }

    if (stopBtn) {
        stopBtn.addEventListener('click', async () => {
            await sendMessage({ action: 'pause' });
            if (statusDiv) statusDiv.innerText = 'Stopped';
        });
    }
});