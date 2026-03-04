# EmailJS Setup Guide - Step by Step

This guide will walk you through setting up EmailJS to send order notifications to wear.mair@gmail.com when customers place orders.

## Step 1: Create EmailJS Account

1. Go to **https://www.emailjs.com/**
2. Click **"Sign Up"** (top right corner)
3. Sign up using:
   - Your email address (wear.mair@gmail.com)
   - Or use Google sign-in for faster setup
4. Verify your email address if required

## Step 2: Add Email Service

1. After logging in, you'll see the **Dashboard**
2. Click on **"Email Services"** in the left sidebar
3. Click **"Add New Service"** button
4. Choose **"Gmail"** as your email service
5. Click **"Connect Account"**
6. Sign in with your Gmail account (wear.mair@gmail.com)
7. Grant permissions when prompted
8. Click **"Create Service"**
9. **Save the Service ID** - you'll need this later (looks like: `service_xxxxxxxxx`)

## Step 3: Create Email Template (Detailed Step-by-Step)

### What You'll See:
When you click "Create New Template", you'll see a form with several fields. Don't worry - we'll fill them one by one!

### Step 3.1: Navigate to Templates
1. Look at the **left sidebar menu** (the menu on the left side of the screen)
2. Find and click on **"Email Templates"** (it usually has an envelope icon 📧 or says "Templates")
3. You'll see a page that says "Email Templates" at the top
4. If you see a list of templates (or an empty list), that's correct!

### Step 3.2: Create New Template
1. Look for a button that says:
   - **"Create New Template"** OR
   - **"Add New Template"** OR
   - **"New Template"** OR
   - A **"+"** button
2. This button is usually:
   - At the **top right** of the page, OR
   - A big button in the **center** of the page
3. Click that button
4. A new page/form will open - this is where you'll create your template

### Step 3.3: Fill in Basic Information

**Template Name:**
- Find the field labeled **"Template Name"** or **"Name"**
- Type exactly: `Order Notification`
- This is just for you to remember what this template is for

**To Email:**
- Find the field labeled **"To Email"** or **"Recipient Email"**
- Type exactly: `wear.mair@gmail.com`
- This is where order emails will be sent

**From Name:**
- Find the field labeled **"From Name"** or **"Sender Name"**
- Type exactly: `Mair Website Orders`
- This is what will show as the sender name in your email

**Subject Line:**
- Find the field labeled **"Subject"** or **"Email Subject"**
- Type exactly: `New Order Received - Order #{{order_number}}`
- The `{{order_number}}` part will be replaced with actual order numbers

### Step 3.4: Create the Email Content

**Find the Content/Message Box:**
- Look for a **large text box** (bigger than the other fields)
- It might be labeled:
  - **"Content"** OR
  - **"Message"** OR
  - **"Email Body"** OR
  - **"Template"** OR
  - **"Email Content"**
- This box is usually below the Subject field
- You might see tabs or buttons like: **"Visual"**, **"Code"**, **"HTML"**, or **"Source"**

**Switch to Code Mode:**
1. Look for a button or tab that says **"Code"**, **"HTML"**, **"Source"**, or **"</>"** (code icon)
2. Click on it to switch to **code editing mode**
3. This will show you a plain text editor where you can paste code

**Copy and Paste This Template:**

Once you're in code mode, copy this entire text and paste it:

```
New Order Received!

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

CUSTOMER INFORMATION:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Name: {{customer_name}}
Email: {{customer_email}}
Phone: {{customer_phone}}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

SHIPPING ADDRESS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
{{shipping_address}}
{{city}}, {{zip_code}}
{{country}}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

ORDER DETAILS:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
{{order_items}}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Order Total: {{order_total}}

Order Notes: {{order_notes}}

Order Date: {{order_date}}
```

**Steps:**
1. Click in the code/text box
2. Select ALL the text above (from "New Order Received!" to the end)
3. Copy it (Ctrl+C or Cmd+C)
4. Click in the EmailJS code editor box
5. Paste it (Ctrl+V or Cmd+V)
6. Make sure all the text appears in the box

**Important Notes About the Template:**
- Make sure you copy **ALL** the text including the `{{variable_name}}` parts
- These curly braces with names inside (like `{{customer_name}}`) are **placeholders**
- They will be automatically replaced with real order information when someone places an order
- **Don't change** the names inside the curly braces - they must match exactly
- The `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━` lines are just visual separators - you can keep them or remove them

**Example of what NOT to change:**
- ✅ Keep: `{{customer_name}}`
- ❌ Don't change to: `{{name}}` or `{{customer}}` or `customer_name` (without curly braces)

**If you can't find Code mode:**
- Some EmailJS versions might just have a plain text box
- In that case, just paste the template directly into the content box
- It should work the same way

### Step 3.5: Save the Template
1. Scroll down to find the **"Save"** button (usually at the bottom right)
2. Click **"Save"**
3. You might see a success message saying "Template saved" or similar

### Step 3.6: Get Your Template ID
After saving, you need to find your Template ID. Here's where to look:

**Option 1: From the Template List**
1. After saving, you'll be taken back to the templates list
2. Find your **"Order Notification"** template
3. Look next to the template name - you might see a code like `template_abc123xyz`
4. **Copy this code**

**Option 2: From Inside the Template**
1. Click on your **"Order Notification"** template name to open it
2. Look at the **top of the page** - you might see the Template ID displayed
3. Or look at the **URL bar** (the web address at the top of your browser)
4. You might see something like: `.../template/template_abc123xyz/...`
5. The part that says `template_abc123xyz` is your Template ID
6. **Copy this code**

**What it looks like:**
- `template_abc123xyz`
- `template_1a2b3c4d`
- `template_xyz789abc`
- Always starts with `template_` followed by letters and numbers

**Save this Template ID somewhere safe** - you'll need to share it with me later!

## Step 4: Get Your Public Key

1. Click on **"Account"** in the left sidebar
2. Scroll to **"API Keys"** section
3. Copy your **Public Key** (looks like: `xxxxxxxxxxxxxxxxxxxx`)
4. **Save this key** - you'll need it for the website

## Step 5: Test the Setup (Optional but Recommended)

### Step 5.1: Open Your Template
1. Go back to **"Email Templates"** in the left sidebar
2. Find your **"Order Notification"** template
3. Click on it to open it

### Step 5.2: Find Test Button
1. Look for a button that says **"Test"**, **"Send Test"**, or **"Preview"**
2. It's usually near the top or bottom of the template page
3. Click it

### Step 5.3: Fill in Test Values
A form will appear asking for test values. Fill in:

- **customer_name:** `Test Customer`
- **customer_email:** `test@example.com`
- **customer_phone:** `+919324110937`
- **shipping_address:** `123 Test Street`
- **city:** `Mumbai`
- **zip_code:** `400001`
- **country:** `India`
- **order_items:** `Signature Calligraphy Tee x1`
- **order_total:** `$299`
- **order_notes:** `This is a test order`
- **order_date:** `December 2024`
- **order_number:** `TEST001`

### Step 5.4: Send Test Email
1. Click **"Send Test Email"** or **"Send"** button
2. Wait a few seconds
3. Check your Gmail inbox (wear.mair@gmail.com)
4. You should see an email with the test information
5. If you don't see it, check your **Spam/Junk** folder

**Note:** Testing is optional - you can skip this and test with a real order later if you prefer.

## Step 6: Add EmailJS to Your Website

The website code will need these three pieces of information:

1. **Service ID** (from Step 2)
2. **Template ID** (from Step 3)
3. **Public Key** (from Step 4)

These will be added to the checkout.html file in the JavaScript code.

## Important Notes

- **Free Plan Limits:**
  - 200 emails per month
  - If you need more, upgrade to a paid plan

- **Security:**
  - The Public Key is safe to use in frontend code
  - EmailJS handles the email sending securely

- **Testing:**
  - Always test with a real order before going live
  - Check spam folder if emails don't arrive

## Troubleshooting

**Email not received?**
- Check spam/junk folder
- Verify email address is correct
- Check EmailJS dashboard for error logs

**Service not connecting?**
- Make sure Gmail account permissions are granted
- Try disconnecting and reconnecting the service

**Template not working?**
- Verify all variable names match exactly
- Check that variables use double curly braces: {{variable_name}}

## Quick Checklist

Use this checklist to track your progress:

- [ ] Step 1: Created EmailJS account
- [ ] Step 2: Connected Gmail service
- [ ] Step 2: Saved Service ID: `_________________`
- [ ] Step 3: Created email template
- [ ] Step 3: Saved Template ID: `_________________`
- [ ] Step 4: Copied Public Key: `_________________`
- [ ] Step 5: (Optional) Sent test email and received it

## Next Steps

Once you have completed all steps and have these three pieces of information:

1. ✅ **Service ID** (from Step 2) - looks like: `service_abc123xyz`
2. ✅ **Template ID** (from Step 3) - looks like: `template_abc123xyz`
3. ✅ **Public Key** (from Step 4) - looks like: `abcdefghijklmnopqrstuvwxyz`

**Share these three codes with me** and I'll integrate them into the checkout page code so orders will automatically email you!

**Example of what to share:**
```
Service ID: service_abc123xyz
Template ID: template_xyz789abc
Public Key: abcdefghijklmnopqrstuvwxyz
```

## Need Help?

If you get stuck at any step:
1. Take a screenshot of what you see
2. Note which step you're on
3. Describe what's happening or what error you see
4. I can help troubleshoot!

