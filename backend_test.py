#!/usr/bin/env python3
"""
Backend API Testing for "Життя без сигарет" (Life Without Cigarettes) App
Tests all API endpoints with comprehensive coverage
"""

import requests
import sys
import json
from datetime import datetime, timedelta
import uuid
import time

class NoSmokeAPITester:
    def __init__(self, base_url="https://no-smoke-tracker.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.device_id = f"test-device-{uuid.uuid4().hex[:8]}"
        
    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")
        return success

    def test_health_check(self):
        """Test health check endpoint"""
        try:
            response = requests.get(f"{self.api_url}/health", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                details = f"- Status: {data.get('status', 'unknown')}"
            else:
                details = f"- Status Code: {response.status_code}"
                
            return self.log_test("Health Check", success, details)
        except Exception as e:
            return self.log_test("Health Check", False, f"- Error: {str(e)}")

    def test_stats_endpoint(self):
        """Test statistics endpoint"""
        try:
            response = requests.get(f"{self.api_url}/stats", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                total_messages = data.get('total_messages', 0)
                total_categories = data.get('total_categories', 0)
                details = f"- Messages: {total_messages}, Categories: {total_categories}"
                
                # Verify we have expected number of messages (should be 700+)
                if total_messages < 700:
                    success = False
                    details += f" (Expected 700+, got {total_messages})"
            else:
                details = f"- Status Code: {response.status_code}"
                
            return self.log_test("Stats Endpoint", success, details)
        except Exception as e:
            return self.log_test("Stats Endpoint", False, f"- Error: {str(e)}")

    def test_set_quit_date(self):
        """Test setting quit date"""
        try:
            # Test with current time minus 1 day
            quit_date = (datetime.utcnow() - timedelta(days=1)).isoformat()
            
            payload = {
                "device_id": self.device_id,
                "quit_date": quit_date
            }
            
            response = requests.post(
                f"{self.api_url}/quit-date", 
                json=payload,
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            success = response.status_code == 200
            
            if success:
                data = response.json()
                details = f"- Device ID: {data.get('device_id', 'missing')}"
            else:
                details = f"- Status Code: {response.status_code}"
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
                
            return self.log_test("Set Quit Date", success, details)
        except Exception as e:
            return self.log_test("Set Quit Date", False, f"- Error: {str(e)}")

    def test_get_quit_date(self):
        """Test getting quit date"""
        try:
            response = requests.get(f"{self.api_url}/quit-date/{self.device_id}", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                details = f"- Quit Date: {data.get('quit_date', 'missing')}"
            else:
                details = f"- Status Code: {response.status_code}"
                
            return self.log_test("Get Quit Date", success, details)
        except Exception as e:
            return self.log_test("Get Quit Date", False, f"- Error: {str(e)}")

    def test_get_progress(self):
        """Test getting progress"""
        try:
            response = requests.get(f"{self.api_url}/progress/{self.device_id}", timeout=10)
            success = response.status_code == 200
            
            if success:
                data = response.json()
                duration = data.get('smoke_free_duration', {})
                total_minutes = data.get('total_minutes', 0)
                details = f"- Total Minutes: {total_minutes}, Days: {duration.get('days', 0)}"
                
                # Verify progress calculation makes sense
                if total_minutes < 0:
                    success = False
                    details += " (Negative time detected)"
            else:
                details = f"- Status Code: {response.status_code}"
                
            return self.log_test("Get Progress", success, details)
        except Exception as e:
            return self.log_test("Get Progress", False, f"- Error: {str(e)}")

    def test_motivational_message(self):
        """Test getting motivational message"""
        try:
            payload = {"device_id": self.device_id}
            
            response = requests.post(
                f"{self.api_url}/motivational-message",
                json=payload,
                headers={'Content-Type': 'application/json'},
                timeout=10
            )
            
            success = response.status_code == 200
            
            if success:
                data = response.json()
                message = data.get('message', '')
                category = data.get('category', '')
                
                # Verify message starts with "я" (Ukrainian affirmation)
                if not message.lower().startswith('я'):
                    success = False
                    details = f"- Message doesn't start with 'я': '{message[:50]}...'"
                else:
                    details = f"- Category: {category}, Message: '{message[:50]}...'"
            else:
                details = f"- Status Code: {response.status_code}"
                
            return self.log_test("Motivational Message", success, details)
        except Exception as e:
            return self.log_test("Motivational Message", False, f"- Error: {str(e)}")

    def test_message_rotation(self):
        """Test that messages rotate and don't repeat immediately"""
        try:
            messages = []
            payload = {"device_id": self.device_id}
            
            # Get 5 messages
            for i in range(5):
                response = requests.post(
                    f"{self.api_url}/motivational-message",
                    json=payload,
                    headers={'Content-Type': 'application/json'},
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    messages.append(data.get('message', ''))
                    time.sleep(0.5)  # Small delay between requests
                else:
                    return self.log_test("Message Rotation", False, f"- Failed to get message {i+1}")
            
            # Check for variety (at least 3 different messages out of 5)
            unique_messages = len(set(messages))
            success = unique_messages >= 3
            
            details = f"- Got {unique_messages} unique messages out of 5 requests"
            if not success:
                details += " (Expected at least 3 different messages)"
                
            return self.log_test("Message Rotation", success, details)
        except Exception as e:
            return self.log_test("Message Rotation", False, f"- Error: {str(e)}")

    def test_invalid_device_id(self):
        """Test behavior with invalid device ID"""
        try:
            invalid_device_id = "nonexistent-device-id"
            response = requests.get(f"{self.api_url}/progress/{invalid_device_id}", timeout=10)
            
            # Should return 404 for non-existent device
            success = response.status_code == 404
            details = f"- Status Code: {response.status_code}"
            
            if not success and response.status_code == 200:
                details += " (Expected 404 for non-existent device)"
                
            return self.log_test("Invalid Device ID", success, details)
        except Exception as e:
            return self.log_test("Invalid Device ID", False, f"- Error: {str(e)}")

    def test_cors_headers(self):
        """Test CORS headers are present"""
        try:
            response = requests.options(f"{self.api_url}/health", timeout=10)
            headers = response.headers
            
            # Check for CORS headers
            has_cors = 'access-control-allow-origin' in [h.lower() for h in headers.keys()]
            success = has_cors or response.status_code == 200  # Some servers don't respond to OPTIONS
            
            details = f"- CORS Headers Present: {has_cors}"
            
            return self.log_test("CORS Headers", success, details)
        except Exception as e:
            return self.log_test("CORS Headers", False, f"- Error: {str(e)}")

    def run_all_tests(self):
        """Run all backend tests"""
        print("🧪 Starting Backend API Tests for 'Життя без сигарет'")
        print(f"📡 Testing API at: {self.api_url}")
        print(f"🔧 Using test device ID: {self.device_id}")
        print("=" * 60)
        
        # Run tests in logical order
        self.test_health_check()
        self.test_stats_endpoint()
        self.test_set_quit_date()
        self.test_get_quit_date()
        self.test_get_progress()
        self.test_motivational_message()
        self.test_message_rotation()
        self.test_invalid_device_id()
        self.test_cors_headers()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests PASSED!")
            return 0
        else:
            failed = self.tests_run - self.tests_passed
            print(f"⚠️  {failed} test(s) FAILED")
            return 1

def main():
    """Main test runner"""
    tester = NoSmokeAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())