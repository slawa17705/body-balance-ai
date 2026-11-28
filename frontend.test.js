const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('service worker JavaScript parses without syntax errors', () => {
    const source = fs.readFileSync(path.join(__dirname, 'public', 'sw.js'), 'utf8');
    assert.doesNotThrow(() => new vm.Script(source, { filename: 'public/sw.js' }));
});

test('all inline JavaScript in the main page parses without syntax errors', () => {
    const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
    const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
    assert.ok(scriptTags.length > 0, 'the main page must contain inline scripts');

    let checked = 0;
    scriptTags.forEach((match, index) => {
        const attributes = match[1] || '';
        const source = match[2] || '';
        if (!source.trim() || /\bsrc\s*=/i.test(attributes)) return;

        const typeMatch = attributes.match(/\btype\s*=\s*["']([^"']+)["']/i);
        const type = (typeMatch?.[1] || '').toLowerCase();
        if (type && !['text/javascript', 'application/javascript', 'module'].includes(type)) return;

        assert.doesNotThrow(
            () => new vm.Script(source, { filename: `public/index.html:inline-script-${index + 1}` }),
            `inline script ${index + 1} must be syntactically valid`
        );
        checked += 1;
    });

    assert.ok(checked >= 3, 'the primary application scripts must be checked');
});

test('isolated client compatibility script parses and is loaded by the main page', () => {
    const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
    const source = fs.readFileSync(path.join(__dirname, 'public', 'client-compat.js'), 'utf8');
    assert.doesNotThrow(() => new vm.Script(source, { filename: 'public/client-compat.js' }));
    assert.match(html, /<script\s+src=["']\/client-compat\.js["']\s+defer\s*>/i);
    for (const id of ['open-gym-finder-btn', 'gym-finder-modal', 'gym-finder-close', 'gym-city-input', 'gym-search-yandex', 'gym-search-2gis']) {
        assert.ok(html.includes('id="' + id + '"'), 'main page must retain #' + id);
    }
    assert.match(source, /yandex\.ru\/maps/);
    assert.match(source, /2gis\.ru\/search/);
    assert.match(source, /location\.assign/);
    assert.match(source, /Escape/);
});

test('active plan screen provides a working route back to the questionnaire', () => {
    const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
    assert.match(html, /id="active-day-view"[\s\S]*?id="edit-profile-btn"/);
    assert.match(html, /id="edit-profile-btn"[\s\S]*?Изменить параметры анкеты/);
    assert.match(html, /edit-profile-btn[\s\S]*?forceFormMode = true;[\s\S]*?refreshMainScreenMode\(\)/);
    assert.ok(html.includes("document.getElementById('questionnaire-view')?.scrollIntoView"));
});
