"""B03 identity and offline regression against the production preview."""
import os
from browser_support import launch, release_origin
from playwright.sync_api import sync_playwright,expect
with release_origin() as origin, sync_playwright() as p:
    browser=launch(p)
    context=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',color_scheme='dark')
    page=context.new_page()
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(origin.url)
    expect(page.get_by_role('heading',name='Escucha. Entrena. Domina.')).to_be_visible()
    expect(page.get_by_text('Sasha y Nieve',exact=True)).to_be_visible()
    assert page.locator('link[rel=apple-touch-icon]').get_attribute('href') == './icon-180.png'
    expect(page.get_by_role('heading',name='Escucha con audífonos')).to_be_visible()
    page.wait_for_function("document.querySelector('.welcome-card img').complete && document.querySelector('.welcome-card img').naturalWidth > 0")
    page.get_by_role('navigation').get_by_role('button',name='Perfil').click()
    page.get_by_label('Nombre de la primera mascota (negra y blanca)').fill('Luna')
    page.get_by_label('Nombre de la segunda mascota (blanca y merle)').fill('Nube')
    page.get_by_role('button',name='Guardar nombres').click()
    expect(page.get_by_text('Nombres guardados.')).to_be_visible()
    page.get_by_role('button',name='Claro',exact=True).click()
    assert page.evaluate('document.documentElement.dataset.theme')=='light'
    page.get_by_role('button',name='Oscuro',exact=True).click()
    assert page.evaluate('document.documentElement.dataset.theme')=='dark'
    page.get_by_role('navigation').get_by_role('button',name='Inicio').click()
    expect(page.get_by_text('Luna y Nube',exact=True)).to_be_visible()
    expect(page.get_by_text('Disponible sin conexión')).to_be_visible()
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    origin.offline()
    page.reload(wait_until='load')
    expect(page.get_by_text('Luna y Nube',exact=True)).to_be_visible()
    page.wait_for_function("document.querySelector('.welcome-card img').complete && document.querySelector('.welcome-card img').naturalWidth > 0")
    assert page.evaluate('document.documentElement.dataset.theme')=='dark'
    page.get_by_role('button',name='Entrenar').click()
    expect(page.get_by_role('heading',name='Academia',exact=True)).to_be_visible()
    assert not errors,errors
    browser.close()
    print('Identity smoke PASS: mascot, rename, local theme, navigation, offline assets, responsive width')
