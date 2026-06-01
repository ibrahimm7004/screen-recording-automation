# fill_and_record.py

import time
import random
import pandas as pd
from datetime import datetime
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.action_chains import ActionChains
from threading import Thread
import subprocess
from pathlib import Path
import pygetwindow as gw
import pyautogui

CSV_PATH = "data.csv"
FORM_URL = r"C:\Users\hp\Desktop\freelance\freelance-projects\form-fill-video-automation\form.html"
VIDEO_OUTPUT = "recording.mp4"
RECORD_DURATION = 30  # seconds
CHROMEDRIVER_PATH = r"chromedriver-win64/chromedriver.exe"

# Live website URL that will appear in the browser (for recording purposes)
LIVE_WEBSITE_URL = "https://demo.ovatheme.com/athens/contact/"


class HumanPersonality:
    """Defines a human personality profile for realistic form filling behavior."""

    def __init__(self):
        # Core personality traits (0-1 scale)
        self.typing_speed = random.uniform(0.3, 1.0)  # Slow to fast
        self.accuracy = random.uniform(0.7, 0.98)  # Error-prone to accurate
        self.efficiency = random.uniform(0.2, 1.0)  # Methodical to efficient
        self.ocd_tendency = random.uniform(0.0, 0.4)  # OCD-like behaviors
        self.patience = random.uniform(0.3, 1.0)  # Impatient to patient

        # Behavior preferences
        self.prefers_tab = random.choices([True, False], weights=[0.6, 0.4])[
            0]  # 60% prefer tab
        self.prefers_mouse = not self.prefers_tab
        self.random_clicks = random.uniform(0.0, 0.3)  # Random screen clicks
        self.field_order_strict = random.choices([True, False], weights=[0.8, 0.2])[
            0]  # 80% follow order

        # Timing characteristics (in seconds)
        self.field_transition_time = random.uniform(
            0.8, 2.5)  # Time between fields
        self.typing_delay = random.uniform(
            0.05, 0.15)  # Delay between characters
        self.thinking_time = random.uniform(
            0.5, 3.0)  # Time to think before actions

        # Mistake patterns
        self.mistake_frequency = {
            'name': random.uniform(0.005, 0.02),      # 0.5-2% for names
            'email': random.uniform(0.01, 0.03),      # 1-3% for emails
            'phone': random.uniform(0.02, 0.08),      # 2-8% for phone numbers
            'date': random.uniform(0.01, 0.04)        # 1-4% for dates
        }

        self.full_clear_frequency = random.uniform(
            0.01, 0.05)  # 1-5% chance of full clear

        print(f"Generated personality: Speed={self.typing_speed:.2f}, Accuracy={self.accuracy:.2f}, "
              f"PrefersTab={self.prefers_tab}, OCD={self.ocd_tendency:.2f}")


def simulate_human_typing(driver, element, text, personality, field_type="text"):
    """
    Simulates human-like typing with personality-based behavior.
    Based on research: Average typing speed is 40 WPM, with 5-10% error rate.
    """
    typed = ""
    mistake_chance = personality.mistake_frequency.get(field_type, 0.03)

    for i, char in enumerate(text):
        # Personality-based mistake simulation
        if random.random() < mistake_chance:
            # Common typing mistakes based on keyboard layout
            if char.isalpha():
                # Adjacent keys on QWERTY keyboard
                adjacent_chars = {
                    'a': ['q', 's', 'z'], 'b': ['v', 'g', 'n'], 'c': ['x', 'v', 'd'],
                    'd': ['s', 'e', 'c', 'f'], 'e': ['w', 's', 'd', 'r'], 'f': ['d', 'r', 'g', 'v'],
                    'g': ['f', 't', 'h', 'b'], 'h': ['g', 'y', 'j', 'n'], 'i': ['u', 'j', 'k', 'o'],
                    'j': ['h', 'u', 'k', 'm'], 'k': ['j', 'i', 'l', 'o'], 'l': ['k', 'o', 'p'],
                    'm': ['n', 'j', 'k'], 'n': ['b', 'h', 'j', 'm'], 'o': ['i', 'k', 'l', 'p'],
                    'p': ['o', 'l'], 'q': ['w', 'a', 's'], 'r': ['e', 'd', 'f', 't'],
                    's': ['a', 'q', 'w', 'e', 'd', 'z', 'x'], 't': ['r', 'f', 'g', 'y'],
                    'u': ['y', 'h', 'j', 'i'], 'v': ['c', 'd', 'f', 'g', 'b'], 'w': ['q', 'a', 's', 'e'],
                    'x': ['z', 'a', 's', 'd', 'c'], 'y': ['t', 'g', 'h', 'u'], 'z': ['a', 's', 'x']
                }
                wrong_char = random.choice(
                    adjacent_chars.get(char.lower(), [char]))
            elif char.isdigit():
                # Adjacent number keys
                adjacent_numbers = {
                    '0': ['9', '-'], '1': ['2', 'q'], '2': ['1', '3', 'q', 'w'],
                    '3': ['2', '4', 'w', 'e'], '4': ['3', '5', 'e', 'r'], '5': ['4', '6', 'r', 't'],
                    '6': ['5', '7', 't', 'y'], '7': ['6', '8', 'y', 'u'], '8': ['7', '9', 'u', 'i'],
                    '9': ['8', '0', 'i', 'o']
                }
                wrong_char = random.choice(adjacent_numbers.get(char, [char]))
            else:
                wrong_char = random.choice(
                    "abcdefghijklmnopqrstuvwxyz0123456789")

            element.send_keys(wrong_char)
            time.sleep(random.uniform(0.04, 0.09))
            element.send_keys(Keys.BACKSPACE)
            time.sleep(random.uniform(0.04, 0.09))

        element.send_keys(char)
        typed += char

        # Personality-based typing speed
        delay = personality.typing_delay * (1 + random.uniform(-0.3, 0.3))
        time.sleep(delay)

    # Personality-based full clear behavior (user realizes they made a mistake)
    if random.random() < personality.full_clear_frequency:
        time.sleep(random.uniform(0.2, 0.5))  # Pause before realizing mistake
        element.send_keys(Keys.CONTROL, "a")
        element.send_keys(Keys.BACKSPACE)
        time.sleep(random.uniform(0.3, 0.8))  # Think about what to type

        # Retype the text
        for char in typed:
            element.send_keys(char)
            time.sleep(personality.typing_delay *
                       (1 + random.uniform(-0.2, 0.2)))


def get_browser_window_bbox(title_substring="chrome"):
    import pygetwindow as gw
    import pyautogui

    windows = gw.getWindowsWithTitle("")

    for w in windows:
        if not w.visible:
            continue

        if title_substring.lower() not in w.title.lower():
            continue

        print(f"✅ Found window: {w.title}")

        # Get window dimensions
        x, y = w.left, w.top
        width, height = w.width, w.height

        # Adjust crop to skip Chrome frame (title bar + address bar + tab bar)
        # Windows Chrome UI height is ~125px (safe default)
        chrome_frame_height = 125

        # Calculate content viewport
        cropped_y = y + chrome_frame_height
        cropped_height = height - chrome_frame_height

        # Sanitize in case of multi-monitor DPI edge cases
        screen_width, screen_height = pyautogui.size()
        x = max(0, x)
        cropped_y = max(0, cropped_y)
        width = min(width, screen_width - x)
        cropped_height = min(cropped_height, screen_height - cropped_y)

        return (x, cropped_y, width, cropped_height)

    raise Exception(
        "Browser window not found. Try adjusting the title substring.")


def simulate_random_screen_interaction(driver, personality):
    """Simulates random screen interactions based on personality."""
    if random.random() < personality.random_clicks:
        # Random clicks on the page (not on form elements)
        try:
            # Click in random areas of the page
            x = random.randint(50, 800)
            y = random.randint(50, 600)

            actions = ActionChains(driver)
            actions.move_by_offset(x, y).click().perform()
            time.sleep(random.uniform(0.1, 0.4))

            # Move back to a neutral position
            actions.move_by_offset(-x, -y).perform()

        except Exception as e:
            pass  # Ignore errors from random clicks


def simulate_field_transition(driver, personality, current_element, next_element):
    """Simulates realistic transition between form fields."""
    # Personality-based transition time
    transition_time = personality.field_transition_time * \
        (1 + random.uniform(-0.2, 0.3))

    if personality.prefers_tab:
        # Tab-based navigation (60% of users)
        current_element.send_keys(Keys.TAB)
        time.sleep(transition_time)
    else:
        # Mouse-based navigation (40% of users)
        simulate_mouse_click_on_field(driver, next_element, personality)

    # Random screen interactions based on personality
    simulate_random_screen_interaction(driver, personality)

    # Thinking time before starting to type
    if random.random() < 0.3:
        time.sleep(personality.thinking_time * random.uniform(0.5, 1.5))


def get_field_order(personality, fields):
    """Determines the order to fill fields based on personality."""
    if personality.field_order_strict:
        # 80% of people follow the natural order
        return fields
    else:
        # 20% of people might skip around or change order
        if random.random() < 0.7:
            # Most of the time, just swap 1-2 adjacent fields
            fields_copy = fields.copy()
            if len(fields_copy) > 1:
                idx1, idx2 = random.sample(range(len(fields_copy)), 2)
                fields_copy[idx1], fields_copy[idx2] = fields_copy[idx2], fields_copy[idx1]
            return fields_copy
        else:
            # Occasionally, more random ordering
            return random.sample(fields, len(fields))


def ensure_correct_date(driver, element, iso_date):
    """Ensures the correct date is set, regardless of previous interaction success."""
    current_value = element.get_attribute('value')

    if current_value != iso_date:
        print(
            f"Date verification failed. Expected: {iso_date}, Got: {current_value}")
        print("Attempting to fix date...")

        # Try multiple methods to set the correct date
        methods = [
            # Method 1: Direct JavaScript setting
            lambda: driver.execute_script(
                "arguments[0].value = arguments[1]", element, iso_date),
            # Method 2: Set attribute
            lambda: driver.execute_script(
                "arguments[0].setAttribute('value', arguments[1])", element, iso_date),
            # Method 3: Clear and type
            lambda: simulate_type_date_directly(driver, element, iso_date),
            # Method 4: Focus and set value
            lambda: (element.click(), element.clear(),
                     element.send_keys(iso_date))
        ]

        for i, method in enumerate(methods, 1):
            try:
                method()
                time.sleep(0.5)

                # Trigger events
                driver.execute_script(
                    "arguments[0].dispatchEvent(new Event('input', { bubbles: true }))", element)
                driver.execute_script(
                    "arguments[0].dispatchEvent(new Event('change', { bubbles: true }))", element)
                driver.execute_script(
                    "arguments[0].dispatchEvent(new Event('blur', { bubbles: true }))", element)

                time.sleep(0.3)

                # Check if it worked
                new_value = element.get_attribute('value')
                if new_value == iso_date:
                    print(f"Date fixed successfully using method {i}")
                    return
                else:
                    print(f"Method {i} failed. Got: {new_value}")

            except Exception as e:
                print(f"Method {i} failed with error: {e}")

        print("All date setting methods failed!")
    else:
        print("Date verification successful!")


def auto_fill_form(row, driver, live_url=None):
    # Generate a unique personality for this form fill
    personality = HumanPersonality()

    time.sleep(random.uniform(1.0, 2.0))

    bbox = get_browser_window_bbox("chrome")

    # Define fields to fill (excluding IP Address and Session ID as requested)
    fields_to_fill = [
        ("name", row["Name"], "name"),
        ("phone", row["Phone Number"], "phone"),
        ("email", row["Email Address"], "email")
    ]

    # Get field order based on personality
    field_order = get_field_order(personality, fields_to_fill)

    print(f"Filling fields in order: {[field[0] for field in field_order]}")

    # Fill each field with visible mouse interactions
    for i, (field_id, value, field_type) in enumerate(field_order):
        elem = driver.find_element(By.ID, field_id)

        # Choose between mouse and tab navigation based on personality
        if personality.prefers_mouse or random.random() < 0.5:  # 50/50 chance for mouse vs tab
            # Use visible mouse movement to click on the field
            simulate_mouse_click_on_field(driver, elem, personality)
        else:
            # Use tab navigation (but still show some mouse movement)
            if i > 0:  # Not the first field
                simulate_tab_navigation(driver, elem, personality)
            else:
                # First field - use mouse to click
                simulate_mouse_click_on_field(driver, elem, personality)

        # Simulate typing with personality
        simulate_human_typing(driver, elem, str(value),
                              personality, field_type)

        # Field transition (except for last field)
        if i < len(field_order) - 1:
            next_elem = driver.find_element(By.ID, field_order[i + 1][0])
            simulate_field_transition(driver, personality, elem, next_elem)
        else:
            # Final field - move to date field
            time.sleep(personality.field_transition_time)
            date_elem = driver.find_element(By.ID, "datetime")
            simulate_field_transition(driver, personality, elem, date_elem)

    # Handle date field with simple, foolproof approach
    date_elem = driver.find_element(By.ID, "datetime")
    simulate_simple_date_typing(driver, date_elem, row["Date"], personality)

    # Handle checkbox with personality-based behavior
    if random.random() > 0.3:
        checkbox = driver.find_element(By.ID, "tcpaConsent")
        simulate_mouse_click_on_field(driver, checkbox, personality)
        time.sleep(random.uniform(0.2, 0.5))

    # Final completion time
    time.sleep(random.uniform(1.5, 3.0))
    driver.quit()


def sanitize_bbox(x, y, width, height, screen_width, screen_height):
    x = max(0, x)
    y = max(0, y)
    width = min(width, screen_width - x)
    height = min(height, screen_height - y)
    return x, y, width, height


def start_screen_recording(output_file, bbox):
    x, y, width, height = bbox

    # ✅ Sanitize the coordinates before using them
    screen_width, screen_height = pyautogui.size()
    x, y, width, height = sanitize_bbox(
        x, y, width, height, screen_width, screen_height)

    subprocess.call([
        r"ffmpeg/bin/ffmpeg.exe", "-y",
        "-f", "gdigrab",
        "-framerate", "30",
        "-offset_x", str(x),
        "-offset_y", str(y),
        "-video_size", f"{width}x{height}",
        "-i", "desktop",
        "-t", str(RECORD_DURATION),
        output_file
    ])


def simulate_mouse_click_on_field(driver, element, personality):
    """Simulates realistic mouse movement and click on a form field."""
    try:
        # Get element location and size
        location = element.location
        size = element.size

        # Calculate target coordinates (center of the element)
        target_x = location['x'] + size['width'] // 2
        target_y = location['y'] + size['height'] // 2

        # Create ActionChains for visible mouse movement
        actions = ActionChains(driver)

        # Move mouse to the element with realistic timing
        actions.move_to_element(element)
        actions.pause(random.uniform(0.2, 0.6))  # Pause before clicking

        # Sometimes hover a bit before clicking (human behavior)
        if random.random() < 0.3:
            # Small random movement around the element
            offset_x = random.randint(-5, 5)
            offset_y = random.randint(-3, 3)
            actions.move_by_offset(offset_x, offset_y)
            actions.pause(random.uniform(0.1, 0.3))
            actions.move_by_offset(-offset_x, -offset_y)
            actions.pause(random.uniform(0.1, 0.3))

        # Click on the element
        actions.click()
        actions.perform()

        time.sleep(random.uniform(0.2, 0.5))

    except Exception as e:
        print(f"Mouse click simulation failed: {e}")
        # Fallback to programmatic click
        element.click()


def simulate_tab_navigation(driver, element, personality):
    """Simulates tab navigation with some mouse movement for realism."""
    # Use tab key for navigation
    driver.switch_to.active_element.send_keys(Keys.TAB)
    time.sleep(personality.field_transition_time)

    # Sometimes add a small mouse movement even when using tab (realistic)
    if random.random() < 0.2:
        try:
            actions = ActionChains(driver)
            actions.move_by_offset(
                random.randint(-10, 10), random.randint(-5, 5))
            actions.perform()
            time.sleep(random.uniform(0.1, 0.3))
        except:
            pass


def simulate_simple_date_typing(driver, element, target_date_str, personality):
    """
    Simple, foolproof date handling - ensures correct date is set and entered properly.
    """
    target_date = datetime.strptime(target_date_str, "%Y-%m-%d")
    iso_date = target_date.strftime("%Y-%m-%d")

    print(f"Setting date to: {iso_date} (target: {target_date_str})")

    # Step 1: Set the default date via JavaScript BEFORE any interaction
    print("Setting default date via JavaScript...")
    driver.execute_script(
        "arguments[0].value = arguments[1]", element, iso_date)
    driver.execute_script(
        "arguments[0].setAttribute('value', arguments[1])", element, iso_date)

    # Trigger events to ensure the date is properly set
    driver.execute_script(
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }))", element)
    driver.execute_script(
        "arguments[0].dispatchEvent(new Event('change', { bubbles: true }))", element)

    time.sleep(0.5)

    # Step 2: Verify the default date is set correctly
    default_value = element.get_attribute('value')
    print(f"Default date set to: {default_value}")

    if default_value != iso_date:
        print(
            f"Warning: Default date not set correctly. Expected: {iso_date}, Got: {default_value}")
        # Force set it again
        element.clear()
        time.sleep(0.2)
        driver.execute_script(
            "arguments[0].value = arguments[1]", element, iso_date)
        time.sleep(0.2)

    # Step 3: Use mouse to click on the date field (for visual recording)
    simulate_mouse_click_on_field(driver, element, personality)

    # Step 4: Simple typing approach - clear and type the date
    print("Typing date directly...")
    element.clear()
    time.sleep(random.uniform(0.1, 0.3))

    # Personality-based thinking time
    thinking_time = personality.thinking_time * random.uniform(0.5, 1.0)
    time.sleep(thinking_time)

    # Type the date character by character
    for char in iso_date:
        element.send_keys(char)
        time.sleep(random.uniform(0.05, 0.15))  # Realistic typing speed

    # Step 5: Final verification and trigger events
    time.sleep(0.3)
    driver.execute_script(
        "arguments[0].dispatchEvent(new Event('input', { bubbles: true }))", element)
    driver.execute_script(
        "arguments[0].dispatchEvent(new Event('change', { bubbles: true }))", element)

    # Step 6: Final verification
    final_value = element.get_attribute('value')
    print(f"Final date field value: {final_value}")

    if final_value != iso_date:
        print(
            f"ERROR: Date still not correct! Expected: {iso_date}, Got: {final_value}")
        # Last resort - force set it
        driver.execute_script(
            "arguments[0].value = arguments[1]", element, iso_date)
        print("Forced date setting as last resort")
    else:
        print("✅ Date set successfully!")

    time.sleep(random.uniform(0.5, 1.5))


# COMMENTED OUT: Complex calendar interaction logic (unresolved issues)
"""
def simulate_date_selection_with_mouse(driver, element, target_date_str, personality):
    # Complex calendar interaction code - commented out due to unresolved issues
    pass

def simulate_calendar_mouse_interaction(driver, element, iso_date, personality):
    # Complex calendar mouse interaction code - commented out due to unresolved issues
    pass
"""


def main():
    print("Starting form fill and record process...")

    data = pd.read_csv(CSV_PATH)
    row = data.iloc[0]

    print(f"Processing data for: {row['Name']}")
    print(f"Target date: {row['Date']}")
    print(f"Email: {row['Email Address']}")
    print(f"Phone: {row['Phone Number']}")
    print(f"IP Address: {row['IP Address']} (will be ignored)")
    print(f"Session ID: {row['Session ID']} (will be ignored)")
    print(f"Fake Chrome interface will display: {LIVE_WEBSITE_URL}")

    # Step 1: Open browser FIRST
    options = Options()
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument("--window-size=1920,1080")

    service = Service(CHROMEDRIVER_PATH)
    driver = webdriver.Chrome(service=service, options=options)

    driver.maximize_window()
    time.sleep(1)

    # Load form
    driver.get(Path(FORM_URL).as_uri())
    time.sleep(1.5)

    # Step 2: Get bounding box
    # or try just "Chrome" if needed
    bbox = get_browser_window_bbox("chrome")

    # Step 3: Start screen recording
    recording_thread = Thread(
        target=start_screen_recording, args=(VIDEO_OUTPUT, bbox))
    recording_thread.start()

    # Step 4: Fill form
    auto_fill_form(row, driver=driver)

    recording_thread.join()
    print("Form fill and recording completed!")


if __name__ == "__main__":
    main()
