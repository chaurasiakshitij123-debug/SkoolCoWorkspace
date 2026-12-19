Skool Co. Workspace | Chat update
For the existing site. Same accounts and passwords. Keep this ZIP and Private outside GitHub.

1. Copy Private/Code.gs into the existing Apps Script Code.gs, save and update the existing web app deployment to a new version. Keep its URL and permissions. No setup run required.
2. Copy the contents of Website into the repository root and push main. No Vercel settings change.
3. Open https://skoolcoworkspace.vercel.app/api/status and check for "Chat update connected". Reload the website.

Open a chat to focus the message field. The mobile browser controls whether its on-screen keyboard appears.
Use the dots under a message to delete your own copy, or delete a message you sent for everyone.
Chat options > Clear chat hides current messages from your account across devices. This cannot be undone in your view. Other people keep their history.
Chat options > Delete chat hides it temporarily. Hidden chats can be restored manually and return on new messages.
Chat options > Exit group removes your membership and cancels your scheduled messages there. It does not delete the group for others. No one is promoted by exiting. If you are the last admin, there will be no member able to manage that group. The built-in Team channel cannot be left.
Already removed accounts disappear from Workspace on refresh. Future removals stay on the admin list for 10 minutes. Access ends immediately and the account remains reserved.
