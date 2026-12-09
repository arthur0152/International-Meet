import json
import urllib.request
import urllib.error
from getpass import getpass

email = input("Test account email: ")
password = getpass("Test account password: ")

data = json.dumps({
    "email": email,
    "password": password
}).encode()

req = urllib.request.Request(
    "http://127.0.0.1:8000/login",
    data=data,
    headers={"Content-Type": "application/json"}
)

try:
    with urllib.request.urlopen(req) as response:
        result = json.loads(response.read())

    token = result.get("access_token") or result.get("token")

    if not token:
        print("Login response fields:", list(result.keys()))
    else:
        print("Login successful.")
        discover_req = urllib.request.Request(
            "http://127.0.0.1:8000/discover",
            headers={"Authorization": "Bearer " + token}
        )

        with urllib.request.urlopen(discover_req) as response:
            profiles = json.loads(response.read())

        print("Discover API status: 200")
        print("Profiles returned:", len(profiles))
        print(profiles)

except urllib.error.HTTPError as error:
    print("HTTP error:", error.code)
    print(error.read().decode())
except Exception as error:
    print("Error:", error)
