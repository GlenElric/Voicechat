# Script to temporarily remove authentication from profile endpoint
with open('main.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the profile endpoint to remove authentication
old_code = """@auth_router.get("/profile", response_model=UserProfile)
async def get_profile(current_user: dict = Depends(get_current_user)):
    return UserProfile(
        id=current_user["id"],
        username=current_user["username"],
        email=current_user["email"],
        full_name=current_user.get("full_name"),
        created_at=datetime.utcnow(),
        last_login=None
    )"""

new_code = """@auth_router.get("/profile", response_model=UserProfile)
async def get_profile():
    # Temporarily without authentication for testing
    demo_user = mock_users.get("demo")
    return UserProfile(
        id=demo_user["id"],
        username=demo_user["username"],
        email=demo_user["email"],
        full_name=demo_user.get("full_name"),
        created_at=datetime.utcnow(),
        last_login=None
    )"""

content = content.replace(old_code, new_code)

with open('main.py', 'w', encoding='utf-8') as f:
    f.write(content)

print("Profile endpoint updated - authentication temporarily removed")
