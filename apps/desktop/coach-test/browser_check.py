"""Exercise the built frontend with local synthetic data and no external requests."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
import mimetypes
import os
import re
import shutil

from playwright.sync_api import sync_playwright, expect

DIST = (Path(__file__).resolve().parents[1] / "dist").resolve()
ORIGIN = "https://study.test"
PASSPHRASE = "synthetic browser check only"
CAPTURES = Path(__file__).resolve().parent / "screenshots"
BLOCKED = []
ERRORS = []


def intercept(route):
    url = urlsplit(route.request.url)
    path = (DIST / (url.path.lstrip("/") or "index.html")).resolve()
    if (url.scheme != "https" or url.netloc != "study.test" or
            not path.is_relative_to(DIST) or route.request.method != "GET"):
        BLOCKED.append(url.hostname)
        return route.abort()
    if url.path == "/favicon.ico":
        return route.fulfill(status=204)
    if not path.is_file():
        ERRORS.append("Missing asset " + url.path)
        return route.abort()
    mime = "text/javascript" if path.suffix in (".js", ".mjs") else mimetypes.guess_type(path.name)[0]
    route.fulfill(path=path, content_type=mime or "application/octet-stream")


def click(page, name):
    page.get_by_role("button", name=name, exact=True).click()
    expect(page.locator("#app")).not_to_have_attribute("inert", "")


def unlock(page):
    page.get_by_label("Private passphrase").fill(PASSPHRASE)
    click(page, "Unlock study coach")


def check_width(page, label):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), label
    page.screenshot(path=CAPTURES / (label + ".png"), full_page=True)


def run(browser):
    context = browser.new_context(timezone_id="America/Chicago", viewport={"width": 1280, "height": 920},
                                  service_workers="block", accept_downloads=True)
    context.route("**/*", intercept)
    page = context.new_page()
    page.set_default_timeout(6000)
    page.on("pageerror", lambda e: ERRORS.append(str(e)))
    page.clock.set_fixed_time(datetime(2026, 12, 17, 21, 0, tzinfo=timezone.utc))
    page.goto(ORIGIN + "/coach/index.html")
    expect(page.get_by_label("Repeat passphrase")).to_be_visible()
    page.keyboard.press("Shift+Tab")
    expect(page.get_by_role("link", name=re.compile("Mission Control"))).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.get_by_label("Private passphrase")).to_be_focused()
    page.get_by_label("Private passphrase").fill(PASSPHRASE)
    page.get_by_label("Repeat passphrase").fill(PASSPHRASE)
    click(page, "Create private profile")
    page.get_by_label("Your outcome").fill("Assess two competing explanations")
    page.get_by_label("Length").select_option("90")
    check_width(page, "setup")
    click(page, "Preview my starting level")
    click(page, "I’m unsure")
    expect(page.locator("[data-step]")).to_be_focused()
    page.reload()
    unlock(page)
    expect(page.get_by_text(re.compile(r"2 OF 12"))).to_be_visible()
    for _ in range(11):
        click(page, "Skip")
    page.get_by_label("Physical energy").select_option("2")
    click(page, "Accept my plan")
    expect(page.get_by_text(re.compile("35 min suggested"))).to_be_visible()
    check_width(page, "today")
    page.set_viewport_size({"width": 320, "height": 800})
    check_width(page, "mobile")
    page.emulate_media(forced_colors="active", reduced_motion="reduce")
    assert page.evaluate("matchMedia('(forced-colors: active)').matches")
    expect(page.get_by_role("button", name="Start studying")).to_be_visible()
    check_width(page, "contrast")
    page.emulate_media(forced_colors="none", reduced_motion="no-preference")
    page.set_viewport_size({"width": 1280, "height": 920})
    click(page, "Start studying")
    click(page, "Review next case")
    click(page, "Show hint")
    click(page, "Skip without score")
    page.reload()
    unlock(page)
    page.get_by_label("Minutes actually studied").fill("23")
    page.get_by_label("Mental focus").select_option("1")
    click(page, "Save and finish")
    expect(page.get_by_text(re.compile("10 min ·")) .first).to_be_visible()
    click(page, "Calendar")
    expect(page.get_by_text(re.compile("23/60 min"))).to_be_visible()
    page.get_by_text("Export future study windows").click()
    with page.expect_download() as schedule:
        click(page, "Download calendar file")
    calendar = schedule.value.path().read_text()
    assert "BEGIN:VEVENT" in calendar and "Assess two" not in calendar and "VALARM" not in calendar
    click(page, "Mentor")
    page.locator("summary").filter(has_text="Preserve what the records show").first.click()
    page.get_by_text("Import a text excerpt").first.click()
    page.get_by_label("Local text or Markdown").first.set_input_files({
        "name": "synthetic.md", "mimeType": "text/markdown", "buffer": b"<b>literal study note</b>"})
    click(page, "Preview excerpt")
    expect(page.get_by_text("<b>literal study note</b>", exact=True)).to_be_visible()
    click(page, "Use in note")
    click(page, "Save this note")
    click(page, "Enable local matching")
    page.get_by_label("Ask about a concept").fill("connect a device to a person")
    click(page, "Find an explanation")
    expect(page.get_by_text("Lesson v1 / identity")).to_be_visible()
    expect(page.get_by_text(re.compile("Your selected note"))).to_have_count(0)
    page.get_by_text("Teach the student", exact=True).click()
    page.get_by_label("Explain what the student missed").fill("The device is shared.")
    click(page, "Compare my correction")
    expect(page.get_by_text(re.compile("Compare with the lesson"))).to_be_visible()
    click(page, "Swap roles again")
    check_width(page, "mentor")
    click(page, "Review")
    page.get_by_text("Create a card from a saved note").click()
    page.get_by_role("button", name=re.compile("Make a card")).click()
    page.get_by_label("Question · up to").fill("Which observation is unverified?")
    click(page, "Use the note as my answer")
    click(page, "Save card")
    page.get_by_text(re.compile("Due .*Which observation")).click()
    click(page, "Reveal my answer")
    click(page, "Recalled · 2026-12-20")
    expect(page.get_by_text(re.compile("Next .*Which observation"))).to_be_visible()
    page.get_by_text("Practice exam · four short answers").click()
    click(page, "Start rehearsal")
    for answer in page.locator("textarea:visible").all():
        answer.fill("unsure")
    click(page, "Reveal explanations")
    expect(page.get_by_text("Your answer · unsure")).to_have_count(4)
    page.clock.set_fixed_time(datetime(2026, 12, 18, 22, 0, tzinfo=timezone.utc))
    click(page, "Calendar")
    page.get_by_text(re.compile("37 min open")).first.click()
    click(page, "Accept move")
    expect(page.get_by_text(re.compile("37 min · Accepted"))).to_be_visible()
    click(page, "Weekly")
    page.get_by_label("Project evidence").filter(visible=True).first.fill("Evidence verified with a separate observation.")
    page.get_by_role("button", name="Save evidence", exact=True).first.click()
    expect(page.locator("#app")).not_to_have_attribute("inert", "")
    click(page, "Open case")
    response = page.get_by_label("Use synthetic information")
    response.fill("The device was ahead, so I need separate evidence.")
    page.clock.set_fixed_time(datetime(2026, 12, 20, 22, 0, tzinfo=timezone.utc))
    page.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(page.locator("#app")).not_to_have_attribute("inert", "")
    expect(response).to_have_value("The device was ahead, so I need separate evidence.")
    expect(response).to_be_focused()
    page.get_by_label("Help used").select_option("unaided")
    click(page, "Save answer and reveal criteria")
    click(page, "Needs revision")
    check_width(page, "weekly")
    click(page, "Lock")
    page.get_by_label("Private passphrase").fill("wrong synthetic password")
    click(page, "Unlock study coach")
    expect(page.get_by_role("alert")).to_contain_text("Could not unlock")
    unlock(page)
    click(page, "Weekly")
    expect(page.get_by_text(re.compile("1 need revision"))).to_be_visible()
    click(page, "Privacy")
    expect(page.get_by_text("No ratings retained.")).to_be_visible()
    page.get_by_label("Mental focus").select_option("4")
    click(page, "Update check-in")
    click(page, "Privacy")
    expect(page.get_by_text("Saved for 2026-12-20")).to_be_visible()
    with page.expect_download() as pending:
        click(page, "Save encrypted backup")
    backup = pending.value.path().read_bytes()
    assert b"Assess two" not in backup and PASSPHRASE.encode() not in backup
    page.get_by_text("Check a backup without restoring it").click()
    page.get_by_label("Backup to check").set_input_files({
        "name": pending.value.suggested_filename, "mimeType": "application/octet-stream", "buffer": backup})
    page.get_by_label("Passphrase for this backup").fill(PASSPHRASE)
    click(page, "Verify backup")
    expect(page.get_by_text(re.compile("Backup verified"))).to_be_visible()
    other = context.new_page()
    other.set_default_timeout(6000)
    other.on("pageerror", lambda e: ERRORS.append(str(e)))
    other.clock.set_fixed_time(datetime(2026, 12, 20, 22, 0, tzinfo=timezone.utc))
    other.goto(ORIGIN + "/coach/index.html")
    unlock(other)
    page.get_by_text("Change private passphrase").click()
    fresh = "rotated synthetic password"
    page.get_by_label("Current passphrase").fill(PASSPHRASE)
    page.get_by_label("New passphrase ·").fill(fresh)
    page.get_by_label("Repeat new passphrase").fill(fresh)
    click(page, "Change passphrase")
    expect(page.get_by_text(re.compile("Passphrase changed"))).to_be_visible()
    expect(other.get_by_role("button", name="Unlock study coach")).to_be_visible()
    other.close()
    click(page, "Lock")
    unlock(page)
    expect(page.get_by_role("alert")).to_contain_text("Could not unlock")
    page.get_by_label("Private passphrase").fill(fresh)
    click(page, "Unlock study coach")
    click(page, "Privacy")
    print("PASS recall card, backup inspection, passphrase rotation, cross-window lock")
    page.get_by_label("Type ERASE").fill("ERASE")
    click(page, "Delete profile")
    expect(page.get_by_label("Repeat passphrase")).to_be_visible()
    print("PASS placement, encrypted reload, lesson, quiz, teach-back, rehearsal, recovery, project evidence, practical, lock, erase, 320/1280 px")
    page.get_by_text("Restore private study", exact=True).click()
    page.get_by_label("Encrypted practice backup").set_input_files({
        "name": pending.value.suggested_filename, "mimeType": "application/octet-stream", "buffer": backup})
    page.get_by_label("Backup passphrase").fill("an incorrect passphrase")
    page.get_by_label("I reviewed the backup date").check()
    click(page, "Restore my backup")
    expect(page.get_by_role("alert")).to_contain_text("Unable to restore")
    expect(page.get_by_label("Repeat passphrase")).to_be_visible()
    page.get_by_label("Backup passphrase").fill(PASSPHRASE)
    click(page, "Restore my backup")
    expect(page.get_by_text("Assess two competing explanations", exact=True)).to_be_visible()
    click(page, "Weekly")
    expect(page.get_by_text(re.compile("1 need revision"))).to_be_visible()
    click(page, "Privacy")
    expect(page.get_by_text("No ratings retained.")).to_be_visible()
    click(page, "Review")
    expect(page.get_by_text(re.compile("Due · 2026-12-20 · Which observation"))).to_be_visible()
    click(page, "Mentor")
    page.locator("summary").filter(has_text="Preserve what the records show").first.click()
    click(page, "Erase note and its cards")
    click(page, "Review")
    expect(page.get_by_text(re.compile("Which observation is unverified"))).to_have_count(0)
    click(page, "Privacy")
    page.get_by_label("Type ERASE").fill("ERASE")
    click(page, "Delete profile")
    expect(page.get_by_label("Repeat passphrase")).to_be_visible()
    print("PASS encrypted profile export, restore, ratings exclusion and deletion")
    page.goto(ORIGIN + "/index.html#/study")
    expect(page.get_by_label("Repeat passphrase")).to_be_visible()
    check_width(page, "integrated")
    page.get_by_label("Private passphrase").fill(PASSPHRASE)
    page.get_by_label("Repeat passphrase").fill(PASSPHRASE)
    click(page, "Create private profile")
    expect(page.get_by_label("Keep course calendar times free")).to_be_visible()
    page.get_by_label("Practice subject").select_option("ai")
    page.get_by_label("Your outcome").fill("Compare model errors")
    page.get_by_label("Length").select_option("365")
    page.get_by_label("Keep course calendar times free").check()
    click(page, "Preview my starting level")
    expect(page.locator("#error")).to_contain_text("Could not check course calendar")
    page.get_by_label("Keep course calendar times free").uncheck()
    click(page, "Preview my starting level")
    expect(page.get_by_text(re.compile("1 OF 12"))).to_be_visible()
    page.get_by_role("link", name="Mission Control", exact=True).first.click()
    expect(page.locator("#app")).to_have_count(0)
    page.go_back()
    expect(page.get_by_role("button", name="Unlock study coach")).to_be_visible()
    print("PASS forced colors, rating expiry with unsaved answer, route exit locks profile")
    page.goto(ORIGIN + "/coach/index.html")
    expect(page.get_by_role("button", name="Unlock study coach")).to_be_visible()
    blocked = context.new_page()
    blocked.set_default_timeout(6000)
    blocked.on("pageerror", lambda e: ERRORS.append(str(e)))
    blocked.add_init_script("""
      const original = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (...args) {
        IDBFactory.prototype.open = original;
        throw new DOMException("Synthetic storage denial", "SecurityError");
      };
    """)
    blocked.goto(ORIGIN + "/coach/index.html")
    expect(blocked.get_by_text("Private storage unavailable", exact=True)).to_be_visible()
    expect(blocked.get_by_role("button", name="Create private profile")).to_have_count(0)
    click(blocked, "Retry private storage")
    expect(blocked.get_by_role("button", name="Unlock study coach")).to_be_visible()
    blocked.close()
    print("PASS transient denial, safe recovery and existing-profile preservation")
    print("PASS built React route, shadow-root mount, unavailable calendar, manual opt-out and ICS export")
    context.close()
    assert not BLOCKED and not ERRORS, (BLOCKED, ERRORS)
    print("PASS no page exceptions, missing assets or external requests")


if __name__ == "__main__":
    assert (DIST / "coach/index.html").is_file(), "Build the desktop assets first"
    CAPTURES.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        bundled = Path(os.environ.get("CHROMIUM_PATH", pw.chromium.executable_path))
        if bundled.is_file():
            app = pw.chromium.launch(executable_path=str(bundled), headless=True)
        elif Path("/usr/lib/chromium/chromium").is_file():
            app = pw.chromium.launch(executable_path=shutil.which("chromium"), headless=True)
        else:
            app = pw.chromium.launch(headless=True)
        try:
            run(app)
        finally:
            app.close()
