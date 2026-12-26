import os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-sandbox'])
    t = b.new_page(viewport={'width': 390, 'height': 850})
    t.set_default_timeout(3000)
    errors = []
    t.on('pageerror', lambda e: errors.append(e))
    t.goto('http://localhost:4195')
    path = Path(tempfile.mkdtemp()) / 'booking.html'
    frame = t.frame_locator('iframe')
    frame.get_by_text('Payment failed').click()
    frame.get_by_text('Retry payment').click()
    frame.get_by_text('Order confirmed').wait_for()
    t.get_by_text('+ Feature').click()
    t.locator('.brief input[required]').fill('Booking')
    t.locator('.brief textarea[required]').fill('Book a call')
    t.locator('.design').fill('--primary: #3344aa;')
    expect(frame.get_by_text('Continue')).to_have_css('background-color', 'rgb(51, 68, 170)')
    with t.expect_download() as d:
        t.get_by_text('Download HTML').click()
    d.value.save_as(str(path))
    t.reload()
    t.get_by_label('Feature',exact=True).select_option('1')
    assert t.locator('.brief input[required]').input_value() == 'Booking'
    assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
    t.get_by_text('Edit screens').click()
    t.get_by_label('Screen title').fill('Pick a date')
    t.get_by_text('Save screens').click()
    t.reload()
    t.get_by_label('Feature',exact=True).select_option('1')
    frame.get_by_text('Pick a date').wait_for()
    t.locator('.brief textarea[required]').fill('Cancel a call')
    assert t.get_by_text('Download HTML').is_disabled()
    t.get_by_label('Feature',exact=True).select_option('0')
    frame.get_by_text('Payment failed').click()
    frame.get_by_text('Restart flow').click()
    frame.get_by_text('Payment found').wait_for()
    t.locator(".brief input[required]").fill("Pending edit")
    t.evaluate("localStorage.setItem('speccheck.features.v1','bad')")
    t.get_by_text('Saved data changed elsewhere.',exact=False).wait_for()
    t.reload()
    t.get_by_role('alert').wait_for()
    t.locator('.brief input[required]').fill('Temporary change')
    assert t.evaluate("localStorage.getItem('speccheck.features.v1')") == 'bad'
    assert not errors, errors
    t.goto(path.as_uri())
    t.get_by_text('Simulate error').click()
    t.get_by_text('Try again').click()
    t.get_by_text('Continue').click()
    t.get_by_text('Completed').wait_for()
    print('Passed')
