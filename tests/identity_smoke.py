"""B03 identity and offline regression against the production preview."""
import os
from playwright.sync_api import sync_playwright,expect
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    context=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',color_scheme='dark')
    page=context.new_page()
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:4173/')
    expect(page.get_by_role('heading',name='Escucha. Entrena. Domina.')).to_be_visible()
    page.wait_for_function("document.querySelector('.welcome-card img').complete && document.querySelector('.welcome-card img').naturalWidth > 0")
    page.get_by_role('navigation').get_by_role('button',name='Perfil').click()
    page.get_by_label('Nombre de la mascota').fill('Luna')
    page.get_by_role('button',name='Guardar nombre').click()
    expect(page.get_by_text('Nombre guardado.')).to_be_visible()
    page.get_by_role('button',name='Claro',exact=True).click()
    assert page.evaluate('document.documentElement.dataset.theme')=='light'
    page.get_by_role('button',name='Oscuro',exact=True).click()
    assert page.evaluate('document.documentElement.dataset.theme')=='dark'
    page.get_by_role('navigation').get_by_role('button',name='Inicio').click()
    expect(page.get_by_text('Luna',exact=True)).to_be_visible()
    expect(page.get_by_text('Disponible sin conexión')).to_be_visible()
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    context.set_offline(True)
    page.reload(wait_until='load')
    expect(page.get_by_text('Luna',exact=True)).to_be_visible()
    page.wait_for_function("document.querySelector('.welcome-card img').complete && document.querySelector('.welcome-card img').naturalWidth > 0")
    assert page.evaluate('document.documentElement.dataset.theme')=='dark'
    page.get_by_role('button',name='Entrenar').click()
    expect(page.get_by_role('heading',name='Academia',exact=True)).to_be_visible()
    assert not errors,errors
    browser.close()
    print('Identity smoke PASS: mascot, rename, local theme, navigation, offline assets, responsive width')
