// --- গ্লোবাল স্টেট ম্যানেজমেন্ট ---
let userState = {
    isLoggedIn: false,
    balance: 0.00,
    username: "Guest",
    email: "",
    offersCompleted: 0,
    completedOffersList: [], 
    joinDate: "",
    accountId: ""
};

let registeredEmails = [];
let authMode = 'signup';

document.addEventListener("DOMContentLoaded", function() {
    loadPersistedAuthState();
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    const regForm = document.getElementById('regForm');
    if (regForm) {
        regForm.style.display = isLoggedIn ? 'none' : 'flex';
    }
    setAuthMode(authMode);
    updateUIElements();
    if (userState.isLoggedIn) {
        switchTab('account');
    }
    if(document.getElementById('regEmail')) document.getElementById('regEmail').value = "";
    if(document.getElementById('regPass')) document.getElementById('regPass').value = "";
    
    // Hide the preloader completely after a short delay
    setTimeout(function() {
        const preloader = document.getElementById('preloader');
        if (preloader) {
            preloader.style.opacity = '0';
            preloader.style.pointerEvents = 'none';
            setTimeout(() => preloader.style.display = 'none', 300);
        }
    }, 500); 
});

function playNotificationSound() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(587.33, audioCtx.currentTime); 
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1);  
        gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
        console.log("Audio constraints applied.");
    }
}

function togglePasswordVisibility() {
    const passInput = document.getElementById('regPass');
    const eyeIcon = document.getElementById('togglePassIcon');
    if (passInput.type === "password") {
        passInput.type = "text";
        eyeIcon.classList.remove('fa-eye');
        eyeIcon.classList.add('fa-eye-slash');
    } else {
        passInput.type = "password";
        eyeIcon.classList.remove('fa-eye-slash');
        eyeIcon.classList.add('fa-eye');
    }
}

// --- ১. ট্যাব সুইচিং সিস্টেম ---
function switchTab(tabName) {
    if (!userState.isLoggedIn && tabName !== 'earn') {
        showLiveToast("Please login first to access this tab!", "#ff4a4a");
        redirectToLoginForm();
        return;
    }

    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.style.display = 'none');

    const menuLinks = document.querySelectorAll('.sidebar a');
    menuLinks.forEach(link => link.classList.remove('active'));

    let targetTabId = 'tab' + tabName.charAt(0).toUpperCase() + tabName.slice(1);
    if(tabName === 'autoearning') targetTabId = 'tabAutoEarning';

    const targetTab = document.getElementById(targetTabId);
    if (targetTab) {
        targetTab.style.display = 'block';
    }

    const activeMenuMap = {
        'earn': 'menuEarn', 'offers': 'menuOffers', 'autoearning': 'menuAutoEarn',
        'social': 'menuSocial', 'promo': 'menuPromo', 'boxes': 'menuBoxes',
        'giveaways': 'menuGiveaways', 'rewards': 'menuRewards', 'withdraw': 'menuWithdraw',
        'history': 'menuHistory', 'leaderboard': 'menuLeaderboard', 'affiliates': 'menuAffiliates',
        'account': 'menuAccount'
    };

    const activeMenuId = activeMenuMap[tabName];
    if (activeMenuId) {
        const activeLink = document.getElementById(activeMenuId);
        if (activeLink) activeLink.classList.add('active');
    }
}

// --- ২. অথেন্টিকেশন ও লগইন হ্যান্ডলিং ---
function handleRegisterSubmit() {
    const nameInput = document.getElementById('regName')?.value.trim();
    const emailInput = document.getElementById('regEmail')?.value.trim();
    const passwordInput = document.getElementById('regPass')?.value.trim();
    const repeatPasswordInput = document.getElementById('regPassRepeat')?.value.trim();
    const agreeTerms = document.getElementById('termsCheckbox')?.checked;

    if (!emailInput || !passwordInput) {
        alert("Please enter a valid email and password!");
        return;
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
    if (!emailRegex.test(emailInput.toLowerCase())) {
        alert("Please enter a valid Gmail address (e.g., user@gmail.com)!");
        return;
    }

    if (authMode === 'signup') {
        if (!nameInput) {
            alert("Please enter your name!");
            return;
        }
        if (passwordInput !== repeatPasswordInput) {
            alert("Passwords do not match! Please check again.");
            return;
        }
        if (!agreeTerms) {
            alert("You must agree to the Privacy Policy to continue.");
            return;
        }
        if (localStorage.getItem(emailInput)) {
            alert("This email is already registered!");
            return;
        }
        localStorage.setItem(emailInput, passwordInput);
        const newAccountId = generateAccountId();
        const todayDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        userState.isLoggedIn = true;
        userState.email = emailInput;
        userState.username = nameInput || emailInput.split('@')[0];
        userState.balance = 0.10;
        userState.joinDate = todayDate;
        userState.accountId = newAccountId;
        saveUserProfile(emailInput, {
            email: userState.email,
            username: userState.username,
            balance: userState.balance,
            joinDate: userState.joinDate,
            accountId: userState.accountId,
            offersCompleted: userState.offersCompleted,
            completedOffersList: userState.completedOffersList
        });
        savePersistedAuthState();
        updateUIElements();
        document.getElementById('navNotificationBtn').classList.add('active');
        document.getElementById('navBellDot').style.display = 'block';
        playNotificationSound();
        showLiveToast("Account created and logged in successfully!", "#24d16c");
        closeLoginModal();
        switchTab('account');
    } else {
        const savedPassword = localStorage.getItem(emailInput);
        if (!savedPassword) {
            alert("Account does not exist! Please Sign Up.");
            return;
        }
        if (savedPassword !== passwordInput) {
            alert("Incorrect password!");
            return;
        }
        const savedProfile = loadUserProfile(emailInput);
        const todayDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        userState.isLoggedIn = true;
        userState.email = emailInput;
        userState.username = savedProfile?.username || emailInput.split('@')[0];
        userState.balance = typeof savedProfile?.balance === 'number' ? savedProfile.balance : 0.30;
        userState.joinDate = savedProfile?.joinDate || todayDate;
        userState.accountId = savedProfile?.accountId || generateAccountId();
        if (!savedProfile) {
            saveUserProfile(emailInput, {
                email: userState.email,
                username: userState.username,
                balance: userState.balance,
                joinDate: userState.joinDate,
                accountId: userState.accountId,
                offersCompleted: userState.offersCompleted,
                completedOffersList: userState.completedOffersList
            });
        }
        savePersistedAuthState();
        updateUIElements();
        document.getElementById('navNotificationBtn').classList.add('active');
        document.getElementById('navBellDot').style.display = 'block';
        playNotificationSound();
        showLiveToast("Logged in successfully!", "#24d16c");
        closeLoginModal();
        switchTab('account');
    }
}

function handleGoogleLoginSimulation() {
    showLiveToast("Google Sign-In is coming soon. Please use email and password!", "#f2a93b");
}

function savePersistedAuthState() {
    localStorage.setItem('marsCashCurrentUser', JSON.stringify({
        email: userState.email,
        username: userState.username,
        balance: userState.balance,
        joinDate: userState.joinDate,
        accountId: userState.accountId,
        isLoggedIn: userState.isLoggedIn
    }));
}

function loadPersistedAuthState() {
    const saved = localStorage.getItem('marsCashCurrentUser');
    if (!saved) return;
    try {
        const persisted = JSON.parse(saved);
        if (persisted && persisted.isLoggedIn && persisted.email) {
            userState.isLoggedIn = true;
            userState.email = persisted.email;
            userState.username = persisted.username || persisted.email.split('@')[0];
            userState.balance = typeof persisted.balance === 'number' ? persisted.balance : 0.30;
            userState.joinDate = persisted.joinDate || "";
            userState.accountId = persisted.accountId || "";
            const savedProfile = loadUserProfile(userState.email);
            if (savedProfile) {
                userState.username = savedProfile.username || userState.username;
                userState.balance = typeof savedProfile.balance === 'number' ? savedProfile.balance : userState.balance;
                userState.joinDate = savedProfile.joinDate || userState.joinDate;
                userState.accountId = savedProfile.accountId || userState.accountId;
                userState.offersCompleted = savedProfile.offersCompleted || 0;
                userState.completedOffersList = savedProfile.completedOffersList || [];
            }
        }
    } catch (e) {
        console.warn('Invalid persisted auth state, clearing.', e);
        localStorage.removeItem('marsCashCurrentUser');
    }
}

function clearPersistedAuthState() {
    localStorage.removeItem('marsCashCurrentUser');
}

function saveUserProfile(email, profile) {
    localStorage.setItem(`marsCashUserProfile_${email}`, JSON.stringify(profile));
}

function loadUserProfile(email) {
    const profileData = localStorage.getItem(`marsCashUserProfile_${email}`);
    if (!profileData) return null;
    try {
        return JSON.parse(profileData);
    } catch (e) {
        console.warn('Invalid user profile data for', email, e);
        localStorage.removeItem(`marsCashUserProfile_${email}`);
        return null;
    }
}

function generateAccountId() {
    return Math.floor(100000000 + Math.random() * 900000000).toString();
}

function setAuthMode(mode) {
    authMode = mode;
    const nameGroup = document.getElementById('groupName');
    const repeatGroup = document.getElementById('groupRepeat');
    const termsGroup = document.getElementById('groupTerms');
    const authLabel = document.querySelector('.auth-label');
    const authHeadline = document.querySelector('.auth-card-header h3');
    const primaryBtn = document.querySelector('.primary-btn');
    const switchText = document.querySelector('.switch-text');

    if (mode === 'login') {
        if (nameGroup) nameGroup.style.display = 'none';
        if (repeatGroup) repeatGroup.style.display = 'none';
        if (termsGroup) termsGroup.style.display = 'none';
        if (authLabel) authLabel.textContent = 'LOGIN';
        if (authHeadline) authHeadline.textContent = 'Welcome back';
        if (primaryBtn) primaryBtn.textContent = 'LOG IN';
        if (switchText) switchText.innerHTML = `Don't have an account? <a href="#" class="link-green" onclick="toggleAuthMode(); return false;">Sign up</a>`;
    } else {
        if (nameGroup) nameGroup.style.display = 'flex';
        if (repeatGroup) repeatGroup.style.display = 'flex';
        if (termsGroup) termsGroup.style.display = 'flex';
        if (authLabel) authLabel.textContent = 'SIGN UP';
        if (authHeadline) authHeadline.textContent = 'Create your account';
        if (primaryBtn) primaryBtn.textContent = 'SIGN IN';
        if (switchText) switchText.innerHTML = `Already have an account? <a href="#" class="link-green" onclick="toggleAuthMode(); return false;">Sign in</a>`;
    }
}

function toggleAuthMode() {
    setAuthMode(authMode === 'signup' ? 'login' : 'signup');
}

function handleTopNavAuthClick() {
    if (userState.isLoggedIn) {
        switchTab('account');
    } else {
        openLoginModal();
    }
}

function openLoginModal() {
    if (userState.isLoggedIn) {
        switchTab('account');
        return;
    }
    setAuthMode('login');
    const overlay = document.getElementById('loginModalOverlay');
    if (overlay) overlay.style.display = 'flex';
    const regEmail = document.getElementById('regEmail');
    if (regEmail) regEmail.focus();
}

function closeLoginModal() {
    const overlay = document.getElementById('loginModalOverlay');
    if (overlay) overlay.style.display = 'none';
}

function redirectToLoginForm() {
    openLoginModal();
}

function handleLogoutUser() {
    userState.isLoggedIn = false;
    userState.balance = 0.00;
    userState.username = "Guest";
    userState.email = "";
    userState.offersCompleted = 0;
    userState.completedOffersList = [];
    userState.joinDate = "";
    userState.accountId = "";
    
    clearPersistedAuthState();
    
    document.getElementById('regEmail').value = "";
    document.getElementById('regPass').value = "";
    
    updateUIElements();
    updateAccountOffersUI();
    document.getElementById('navBellDot').style.display = 'none';
    document.getElementById('navNotificationBtn').classList.remove('active');
    
    showLiveToast("Logged out successfully.", "#f2a93b");
    switchTab('earn');
}

function updateUIElements() {
    document.getElementById('navBalance').innerText = userState.balance.toFixed(2);
    document.getElementById('boxEarnings').innerText = `$${userState.balance.toFixed(2)}`;
    document.getElementById('boxOffers').innerText = userState.offersCompleted;
    
    const ticker = document.getElementById('liveTickerBar');
    const stepsBlock = document.getElementById('stepsSectionBlock');
    const startBtn = document.getElementById('heroStartBtn');
    const earnWallsSection = document.getElementById('earnWallsSection');
    const withdrawHomeSection = document.querySelector('.withdraw-home-section');
    const navBalanceBadge = document.getElementById('navBalanceBadge');

    if (userState.isLoggedIn) {
        document.body.classList.add('logged-in');
        document.body.classList.remove('not-logged-in');
        document.getElementById('navAuthBtn').style.display = 'none';
        document.getElementById('regForm').style.display = 'none';
        document.getElementById('menuAccount').style.display = 'block';
        if (navBalanceBadge) navBalanceBadge.style.display = 'flex';
        if (earnWallsSection) earnWallsSection.style.display = 'block';
        if (withdrawHomeSection) withdrawHomeSection.style.display = 'none';
        
        // লগইন হলে রানিং নোটিশ বার দেখাবে এবং স্টেপস/স্টার্ট বাটন হাইড হবে
        if(ticker) ticker.style.display = 'block';
        if(stepsBlock) stepsBlock.style.display = 'none';
        if(startBtn) startBtn.style.display = 'none';
        
        document.getElementById('pMainUser').innerText = userState.username;
        document.getElementById('usernameField').value = userState.username;
        document.getElementById('emailField').value = userState.email;
        const profId = document.getElementById('profId');
        if (profId) profId.innerText = userState.accountId || 'N/A';
        const joinDateLabel = document.getElementById('joinDateLabel');
        if (joinDateLabel) joinDateLabel.innerText = userState.joinDate || 'N/A';
    } else {
        document.body.classList.remove('logged-in');
        document.body.classList.add('not-logged-in');
        document.getElementById('navAuthBtn').style.display = 'block';
        document.getElementById('regForm').style.display = 'block';
        document.getElementById('menuAccount').style.display = 'none';
        const profId = document.getElementById('profId');
        if (profId) profId.innerText = 'N/A';
        const joinDateLabel = document.getElementById('joinDateLabel');
        if (joinDateLabel) joinDateLabel.innerText = 'N/A';
        
        // লগআউট থাকলে নোটিশ বার লুকিয়ে আগেরগুলো আবার দেখাবে
        if(ticker) ticker.style.display = 'none';
        if(stepsBlock) stepsBlock.style.display = 'flex';
        if(startBtn) startBtn.style.display = 'block';
        if (navBalanceBadge) navBalanceBadge.style.display = 'none';
        if (earnWallsSection) earnWallsSection.style.display = 'none';
        if (withdrawHomeSection) withdrawHomeSection.style.display = 'block';
        
        document.getElementById('navAuthBtn').innerHTML = `<i class="fa-solid fa-user"></i> LOGIN / SIGN-UP`;
    }
}

function toggleAccountSubTab(type) {
    const profBtn = document.getElementById('subBtnProfile');
    const offersBtn = document.getElementById('subBtnOffers');
    const debtBtn = document.getElementById('subBtnDebt');
    
    const settingsBox = document.getElementById('accountProfileSettingsBox');
    const offersBox = document.getElementById('accountOffersBox');
    const debtBox = document.getElementById('accountDebtBox');

    profBtn.classList.remove('active');
    offersBtn.classList.remove('active');
    if(debtBtn) debtBtn.classList.remove('active');

    settingsBox.style.display = 'none';
    offersBox.style.display = 'none';
    if(debtBox) debtBox.style.display = 'none';

    if (type === 'offers') {
        offersBtn.classList.add('active');
        offersBox.style.display = 'block';
        updateAccountOffersUI(); 
    } else if (type === 'debt') {
        if(debtBtn) debtBtn.classList.add('active');
        if(debtBox) debtBox.style.display = 'block';
    } else {
        profBtn.classList.add('active');
        settingsBox.style.display = 'block';
    }
}

function updateAccountOffersUI() {
    const container = document.getElementById('accountOffersList');
    if (userState.completedOffersList.length === 0) {
        container.innerHTML = `<div class="empty-offers-box"><i class="fa-solid fa-folder-open"></i><p>You haven't completed any offers yet.</p></div>`;
    } else {
        let listHTML = '<div class="offers-display-list">';
        userState.completedOffersList.forEach(item => {
            listHTML += `
                <div class="offer-row-item" style="margin-top: 10px;">
                    <div class="o-logo-box" style="background:#112015;"><i class="fa-solid fa-square-check" style="color:#24d16c;"></i></div>
                    <div class="o-details"><h4>${item.name}</h4><p>Completed successfully on ${item.date}</p></div>
                    <div class="o-reward-pts" style="color:#24d16c;">+$${item.reward.toFixed(2)} USD</div>
                </div>`;
        });
        listHTML += '</div>';
        container.innerHTML = listHTML;
    }
}

// --- ৩. অফার কমপ্লিশন হ্যান্ডলিং ---
function completeOfferSimulation(offerName, rewardAmount) {
    if (!userState.isLoggedIn) {
        showLiveToast("Please login first to complete offers!", "#ff4a4a");
        redirectToLoginForm();
        return;
    }
    
    userState.balance += rewardAmount;
    userState.offersCompleted += 1;
    const currentDate = new Date().toLocaleTimeString();
    userState.completedOffersList.push({ name: offerName, reward: rewardAmount, date: currentDate });
    
    updateUIElements();
    document.getElementById('navNotificationBtn').classList.add('active');
    document.getElementById('navBellDot').style.display = 'block';
    playNotificationSound();
    showLiveToast(`Offer Completed! +$${rewardAmount} added.`, "#24d16c");
}

// --- ৪. প্রোমো কোড ভ্যালিডেশন সিস্টেম ---
function validatePromoCode() {
    if (!userState.isLoggedIn) {
        showLiveToast("Please login first to claim codes!", "#ff4a4a");
        return;
    }
    const code = document.getElementById('promoInput').value.trim().toUpperCase();
    const msgLabel = document.getElementById('promoStatusMessage');

    if (code === "MARS2026") {
        userState.balance += 1.50;
        updateUIElements();
        msgLabel.style.color = "#24d16c";
        msgLabel.innerText = "Success! $1.50 has been successfully credited.";
        showLiveToast("Promo code activated! +$1.50", "#24d16c");
        document.getElementById('promoInput').value = "";
    } else {
        msgLabel.style.color = "#ff4a4a";
        msgLabel.innerText = "Invalid Promo Code! Please check again.";
    }
}

function checkNotifications() {
    if(document.getElementById('navBellDot').style.display === 'block') {
        document.getElementById('navBellDot').style.display = 'none';
        showLiveToast("All notifications have been cleared.", "#24d16c");
    } else {
        showLiveToast("No new notifications.", "#637b6b");
    }
}

// --- ৫. লাইভ চ্যাট সিস্টেম ---
function handleChatInput(event) {
    if (event.key === 'Enter') {
        const inputField = document.getElementById('msgInput');
        const messageText = inputField.value.trim();
        if (messageText === "") return;

        const chatArea = document.getElementById('chatArea');
        const senderName = userState.isLoggedIn ? userState.username : "Guest_User";
        const userMsgHTML = `<div class="chat-msg" style="border-left: 2px solid #24d16c; padding-left: 5px;"><h6>${senderName}:</h6><p>${messageText}</p></div>`;
        chatArea.insertAdjacentHTML('beforeend', userMsgHTML);
        inputField.value = "";
        chatArea.scrollTop = chatArea.scrollHeight;
    }
}

function changeUsernameProfile() {
    const newName = document.getElementById('usernameField').value.trim();
    if(newName.length < 4) {
        showLiveToast("Username must be at least 4 characters.", "#ff4a4a");
        return;
    }
    userState.username = newName;
    updateUIElements();
    showLiveToast("Username updated successfully!", "#24d16c");
}

let selectedWithdrawMethod = "";
function openWithdrawForm(methodName) {
    if (!userState.isLoggedIn) {
        showLiveToast("Please login first to withdraw!", "#ff4a4a");
        redirectToLoginForm();
        return;
    }
    selectedWithdrawMethod = methodName;
    document.getElementById('currentMethod').innerText = methodName;
    document.getElementById('withdrawFormBox').style.display = 'block';
    document.getElementById('withdrawFormBox').scrollIntoView({ behavior: 'smooth' });
}

function processUserWithdrawal() {
    const walletDetails = document.getElementById('walletInput').value.trim();
    const amount = parseFloat(document.getElementById('amountInput').value);

    if (!walletDetails || isNaN(amount) || amount <= 0) {
        showLiveToast("Please enter valid details.", "#ff4a4a");
        return;
    }
    if (amount > userState.balance) {
        showLiveToast("Insufficient balance.", "#ff4a4a");
        return;
    }

    userState.balance -= amount;
    updateUIElements();

    const globalHistoryTable = document.getElementById('historyTableBody');
    const accountDebtTable = document.getElementById('accountDebtTableBody');
    const txId = "#" + Math.floor(100000 + Math.random() * 900000);
    
    const rowHTML = `<tr>
        <td>${txId}</td><td>${selectedWithdrawMethod}</td><td>${walletDetails}</td><td>$${amount.toFixed(2)}</td>
        <td><span class="status-badge" style="background: rgba(242,169,59,0.15); color: #f2a93b; padding: 3px 8px; border-radius:4px;">Pending</span></td>
    </tr>`;

    if(globalHistoryTable) globalHistoryTable.insertAdjacentHTML('afterbegin', rowHTML);
    if(accountDebtTable) {
        if(accountDebtTable.innerHTML.includes("No cashouts submitted yet.")) {
            accountDebtTable.innerHTML = rowHTML;
        } else {
            accountDebtTable.insertAdjacentHTML('afterbegin', rowHTML);
        }
    }
    showLiveToast("Withdrawal submitted successfully!", "#24d16c");
    document.getElementById('walletInput').value = "";
    document.getElementById('amountInput').value = "";
    document.getElementById('withdrawFormBox').style.display = 'none';
}

function triggerWallPopup(wallName) {
    if (!userState.isLoggedIn) {
        showLiveToast("Please login first to check offerwalls!", "#ff4a4a");
        redirectToLoginForm();
        return;
    }
    const modal = document.getElementById('comingSoonModal');
    modal.querySelector('h2').innerText = `${wallName} Coming Soon`;
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('comingSoonModal').style.display = 'none';
}

function showLiveToast(message, color = "#24d16c") {
    const toast = document.getElementById('bonusToastAlert');
    if(!toast) return;
    toast.className = "live-alert-toast";
    toast.style.background = color;
    toast.style.color = (color !== "#24d16c") ? "#fff" : "#000";
    toast.innerHTML = `<i class="fa-solid fa-bell"></i> <span>${message}</span>`;
    toast.style.display = 'flex';
    setTimeout(() => { toast.style.display = 'none'; }, 4000);
}

// ব্যাকগ্রাউন্ড চ্যাট লুপ
const sampleUsers = ["Alpha_Earn", "CryptoKing", "Rahat_99", "Alex2026", "Mim_Islam"];
const sampleMessages = ["Just withdrew $5 via Litecoin!", "Is Primewall survey working?", "Platform looks clean!"];
setInterval(() => {
    const chatArea = document.getElementById('chatArea');
    if (chatArea) {
        const randomUser = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
        const randomMsg = sampleMessages[Math.floor(Math.random() * sampleMessages.length)];
        const msgHTML = `<div class="chat-msg"><h6>${randomUser}:</h6><p>${randomMsg}</p></div>`;
        chatArea.insertAdjacentHTML('beforeend', msgHTML);
        chatArea.scrollTop = chatArea.scrollHeight;
    }
}, 9000);
