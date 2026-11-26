"""Local browser smoke test with isolated round/check fixtures. Requires Playwright."""
import json
import mimetypes
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[2]
set_id='tnpsc/maths/simple-interest'
row=json.loads((root/f'assets/quiz-data/{set_id}.json').read_bytes())['questions'][5]
def local(route):
    url=urlsplit(route.request.url)
    if url.netloc!='audit.test':
        return route.abort()
    if url.path=='/api/quiz/round':
        return route.fulfill(json={'set':set_id,'ids':[5],'token':'fixture','questions':[{'id':5,'question':row['question'],'options':row['options']}]})
    if url.path=='/api/quiz/check':
        return route.fulfill(json={'id':5,'answer_index':row['answer_index'],'explanation':row['explanation']})
    file=(root/unquote(url.path).lstrip('/')).resolve()
    if not file.is_relative_to(root): return route.abort()
    if file.is_dir(): file=file/'index.html'
    if file.is_file(): return route.fulfill(body=file.read_bytes(),content_type=(mimetypes.guess_type(file)[0] or 'application/octet-stream')+('; charset=utf-8' if file.suffix in ('.html','.js','.css') else ''))
    return route.fulfill(status=404)
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width in (390,1366):
        page=browser.new_page(viewport={'width':width,'height':820},service_workers='block')
        page.route('**/*',local)
        page.goto('https://audit.test/'+set_id+'/')
        assert page.locator('article.mg-seo-question').count()==25
        overflow=page.evaluate('document.documentElement.scrollWidth-innerWidth')
        if overflow:
            print(page.evaluate("Array.from(document.querySelectorAll('body *')).filter(e=>e.getBoundingClientRect().right>innerWidth+2).slice(0,12).map(e=>[e.tagName,e.className,Math.round(e.getBoundingClientRect().right)])"))
        page.locator('[data-start-quiz]').first.click()
        page.locator('[data-options] button').nth(1).press('Enter')
        page.get_by_text(row['explanation'],exact=False).last.wait_for()
        assert row['explanation'] in page.locator('[data-feedback]').inner_text()
        print(f'{width}px viewport: keyboard answer reveal passed; horizontal overflow {overflow}px')
        assert overflow==0
        page.goto('https://audit.test/pyq/tnpsc/2013/group-2-tamil/')
        tamil_letters=page.evaluate("Array.from(document.body.innerText).filter(c=>c>='\u0b80'&&c<='\u0bff').length")
        assert tamil_letters>100
        print(f'Tamil paper rendered at {width}px')
        page.close()
    browser.close()
