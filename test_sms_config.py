#!/usr/bin/env python3
"""
SMS Configuration Tester
Tests if the free Textbelt SMS configuration is available.
"""

import os
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

def test_sms_config():
    """Test free Textbelt SMS configuration"""
    print("\n" + "="*60)
    print("TEXTBELT SMS CONFIGURATION TESTER")
    print("="*60 + "\n")
    
    service = os.getenv('SMS_SERVICE', '').strip()
    api_url = os.getenv('SMS_API_URL', '').strip()
    api_key = os.getenv('SMS_API_KEY', '').strip()
    
    print("Checking environment variables...")
    print(f"  SMS_SERVICE: {'✓ Found' if service else '✗ Missing'}")
    print(f"  SMS_API_URL: {'✓ Found' if api_url else '✗ Missing'}")
    print(f"  SMS_API_KEY: {'✓ Found' if api_key else '✗ Missing'}")
    
    if service.lower() != 'textbelt' or not api_url or not api_key:
        print("\n❌ INVALID SMS CONFIGURATION")
        print("Please create a .env file with:")
        print("  SMS_SERVICE=textbelt")
        print("  SMS_API_URL=https://textbelt.com/text")
        print("  SMS_API_KEY=textbelt")
        return False
    
    print("\n✓ SMS configuration looks correct!")
    print("\nNext steps:")
    print("  1. Start the backend: python app.py")
    print("  2. Enable SMS in Settings with your mobile number")
    print("  3. SMS alerts will trigger when distractions are detected")
    return True

if __name__ == '__main__':
    success = test_sms_config()
    sys.exit(0 if success else 1)
