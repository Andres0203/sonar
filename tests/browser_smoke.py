"""Optional end-to-end smoke; run against npm run preview -- --host 127.0.0.1."""
import os
from browser_support import launch, url
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser=launch(p)
    context=browser.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce')
    page=context.new_page()
    errors=[]
    page.on('pageerror', lambda e:errors.append(str(e)))
    page.goto(url())
    if page.get_by_role('navigation',name='Navegación principal').count(): page.get_by_role('button',name='Laboratorio',exact=True).click()
    expect(page.get_by_role('heading',name='Escucha la diferencia.')).to_be_visible()
    a=page.get_by_role('button',name='A · Original')
    b=page.get_by_role('button',name='B · EQ')
    stop=page.get_by_role('button',name='Detener')
    expect(a).to_be_disabled()
    page.get_by_role('checkbox').check()
    a.click()
    expect(page.locator('.status')).to_have_text('Reproduciendo A')
    b.click()
    expect(page.locator('.status')).to_have_text('Reproduciendo B')
    stop.click()
    expect(page.locator('.status')).to_have_text('En espera')
    page.get_by_role('button',name='Tono',exact=True).click()
    page.locator('select').select_option('125')
    page.get_by_role('button',name='Reproducir tono').click()
    expect(page.locator('.status')).to_have_text('Reproduciendo A')
    expect(page.locator('.status')).to_have_text('En espera',timeout=4000)
    page.get_by_role('button',name='Reproducir tono').click()
    page.get_by_role('checkbox').uncheck()
    expect(page.locator('.status')).to_have_text('En espera')
    expect(page.get_by_role('button',name='Reproducir tono')).to_be_disabled()
    expect(page.get_by_text('Disponible sin conexión')).to_be_visible(timeout=12000)
    page.evaluate("navigator.serviceWorker.ready")
    expect(page.locator('body')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'mobile overflow'
    context.set_offline(True)
    page.reload(wait_until='load')
    if page.get_by_role('navigation',name='Navegación principal').count(): page.get_by_role('button',name='Laboratorio',exact=True).click()
    expect(page.get_by_role('heading',name='Escucha la diferencia.')).to_be_visible()
    page.get_by_role('checkbox').check()
    page.get_by_role('button',name='A · Original').click()
    expect(page.locator('.status')).to_have_text('Reproduciendo A')
    expect(page.locator('.status')).to_have_text('En espera',timeout=4000)
    assert not errors,errors
    context.set_offline(False)
    page.set_viewport_size({'width':1024,'height':768})
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'desktop overflow'
    browser.close()
    print('Chromium smoke: confirmation gate, A/B, stop, tone, natural end, offline reload and playback, responsive width, no runtime errors: PASS')
