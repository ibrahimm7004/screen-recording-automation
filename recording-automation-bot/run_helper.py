# run_helper.py

import os
import subprocess
import sys
from pathlib import Path


def main():
    # Paths
    BASE_DIR = Path(__file__).resolve().parent
    form_path = BASE_DIR / "form.html"
    data_path = BASE_DIR / "data.csv"
    script_path = BASE_DIR / "fill_and_record.py"

    print("Form Fill Video Automation - Setup and Run")
    print("=" * 50)

    # Step 1: Ensure required files exist
    print("Checking required files...")
    required_files = [
        (form_path, "HTML Form"),
        (data_path, "CSV Data"),
        (script_path, "Main Script")
    ]

    for file_path, description in required_files:
        if file_path.exists():
            print(f"✅ {description}: {file_path.name}")
        else:
            print(f"❌ {description}: {file_path.name} - MISSING!")
            return False

    # Step 2: Check for dependencies
    print("\nChecking dependencies...")
    try:
        import selenium
        print("✅ Selenium")
    except ImportError:
        print("❌ Selenium - Please install: pip install selenium")
        return False

    try:
        import pandas
        print("✅ Pandas")
    except ImportError:
        print("❌ Pandas - Please install: pip install pandas")
        return False

    # Step 3: Check for ChromeDriver
    chromedriver_path = BASE_DIR / "chromedriver-win64" / "chromedriver.exe"
    if chromedriver_path.exists():
        print("✅ ChromeDriver")
    else:
        print("❌ ChromeDriver - Please ensure chromedriver-win64 folder exists")
        return False

    # Step 4: Check for FFmpeg
    ffmpeg_path = BASE_DIR / "ffmpeg" / "bin" / "ffmpeg.exe"
    if ffmpeg_path.exists():
        print("✅ FFmpeg")
    else:
        print("❌ FFmpeg - Please ensure ffmpeg folder exists")
        return False

    print("\nAll dependencies found! Starting form fill and recording...")
    print("=" * 50)

    # Step 5: Run the script
    try:
        result = subprocess.run([sys.executable, str(script_path)],
                                capture_output=False, text=True)

        if result.returncode == 0:
            print("\n✅ Form fill and recording completed successfully!")
            print(f"📹 Video saved as: {BASE_DIR / 'recording.mp4'}")
        else:
            print(f"\n❌ Script failed with return code: {result.returncode}")
            return False

    except Exception as e:
        print(f"\n❌ Error running script: {e}")
        return False

    return True


if __name__ == "__main__":
    success = main()
    if not success:
        print("\n💡 Troubleshooting tips:")
        print("- Make sure all required files are in the same directory")
        print("- Install missing Python packages: pip install selenium pandas")
        print("- Ensure ChromeDriver and FFmpeg are properly extracted")
        print("- Check that Chrome browser is installed")
        sys.exit(1)
