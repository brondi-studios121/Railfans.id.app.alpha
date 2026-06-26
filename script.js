// ============================================================
// RAILFANS.ID - SCRIPT.JS (FIREBASE + LOGIN REDIRECT)
// ============================================================

let currentUser = null;
let currentUserData = null;
let uploadedImageData = null;
let avatarImageData = null;
let unsubscribePosts = null;
let unsubscribeUnreadBadge = null;

// ===== HELPER: ESCAPE HTML (cegah injeksi dari caption/komentar user lain) =====
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// ===== CEK SESSION =====
auth.onAuthStateChanged(user => {
    if (!user) {
        if (unsubscribePosts) { unsubscribePosts(); unsubscribePosts = null; }
        if (unsubscribeUnreadBadge) { unsubscribeUnreadBadge(); unsubscribeUnreadBadge = null; }
        window.location.href = 'login.html';
    } else {
        currentUser = user;
        loadUserData(user.uid);
        loadPosts();
        listenUnreadBadge();
    }
});

// ===== LOAD USER DATA =====
function loadUserData(uid) {
    db.collection('users').doc(uid).get().then(doc => {
        if (doc.exists) {
            currentUserData = doc.data();
            updateProfileUI();
        } else {
            createUserProfile(uid);
        }
    });
}

function createUserProfile(uid) {
    const defaultData = {
        name: 'Railfans',
        nameLower: 'railfans',
        bio: '📷 Railfans | Pecinta kereta api',
        avatar: '🚂',
        email: currentUser.email,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    db.collection('users').doc(uid).set(defaultData).then(() => {
        currentUserData = defaultData;
        updateProfileUI();
    });
}

function updateProfileUI() {
    if (!currentUserData) return;
    const name = currentUserData.name || 'Railfans';
    const bio = currentUserData.bio || '📷 Railfans | Pecinta kereta api';
    const avatar = currentUserData.avatar || '🚂';
    const elNameBig = document.getElementById('profileNameBig');
    const elNameTitle = document.getElementById('profileNameTitle');
    const elBioBig = document.getElementById('profileBioBig');
    const elAvatarBig = document.getElementById('profileAvatarBig');
    if (elNameBig) elNameBig.textContent = name;
    if (elNameTitle) elNameTitle.textContent = name;
    if (elBioBig) elBioBig.textContent = bio;
    if (elAvatarBig) elAvatarBig.textContent = avatar;
}

// ===== LOGOUT =====
function logout() {
    if (confirm('🚪 Yakin mau keluar?')) {
        auth.signOut().then(() => {
            window.location.href = 'login.html';
        });
    }
}

// ===== POSTINGAN =====
function loadPosts() {
    if (!currentUser) return;
    if (unsubscribePosts) { unsubscribePosts(); unsubscribePosts = null; }
    unsubscribePosts = db.collection('posts').orderBy('createdAt', 'desc').onSnapshot(snapshot => {
        const posts = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            data.id = doc.id;
            posts.push(data);
        });
        renderFeed(posts);
        updatePostCount(posts.length);
        updateProfileStats(posts.length);
        renderProfileGrid(posts);
    });
}

function renderFeed(posts) {
    const container = document.getElementById('feedContainer');
    if (!container) return;
    container.innerHTML = '';
    if (posts.length === 0) {
        container.innerHTML = '<p style="text-align:center;color:#999;padding:30px;">Belum ada postingan. Jadi yang pertama!</p>';
        return;
    }
    posts.forEach(post => {
        const card = createCardFromPost(post);
        container.appendChild(card);
    });
}

function createCardFromPost(post) {
    const card = document.createElement('article');
    card.className = 'card';
    card.dataset.id = post.id;
    const isImage = post.image && post.image.startsWith('http');
    const isTextPost = post.postType === 'text';
    const likeSVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;
    const commentSVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`;
    const shareSVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`;
    const bookmarkSVG = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
    const isLiked = post.likes && post.likes.includes(currentUser.uid);
    const likeClass = isLiked ? 'liked' : '';
    const likeColor = isLiked ? '#e74c3c' : '#555';

    const mediaBlock = isTextPost
        ? `<div class="card-text-post">${escapeHTML(post.caption || '')}</div>`
        : `<div class="card-image" style="${isImage ? 'background:#2c3e50; padding:0; height:auto; min-height:250px;' : ''}">
            ${isImage ? `<img src="${post.image}" alt="Momen kereta">` : `<span class="train-emoji">${escapeHTML(post.emoji || '🚂')}</span>`}
            <div class="caption-overlay">
                <strong>${escapeHTML(post.caption || 'Momen kereta')}</strong>
            </div>
        </div>`;

    card.innerHTML = `
        <div class="card-header">
            <div class="card-avatar" style="${post.uid === 'B' ? 'background:#3498db;' : ''}">${escapeHTML(post.avatar || 'R')}</div>
            <div class="card-user">
                <span class="name">${escapeHTML(post.username || 'Railfans')}</span>
                <span class="location">${escapeHTML(post.location || '📍 Stasiun')} • ${escapeHTML(post.time || 'baru saja')}</span>
            </div>
            ${post.uid === currentUser.uid ? `<span class="card-menu" onclick="deletePost('${post.id}')">🗑️</span>` : ''}
        </div>
        ${mediaBlock}
        <div class="card-actions">
            <button onclick="toggleLike('${post.id}', this)" class="${likeClass}" style="color:${likeColor}">${likeSVG} <span class="like-count">${(post.likes || []).length}</span></button>
            <button onclick="toggleCommentSection('${post.id}')">${commentSVG} <span>${(post.comments || []).length}</span></button>
            <button onclick="alert('↗️ Bagikan ke railfans lain!')">${shareSVG}</button>
            <button style="margin-left:auto; color:#999;" onclick="alert('📌 Simpan momen ini')">${bookmarkSVG}</button>
        </div>
        <div class="card-comments" id="commentSection_${post.id}">
            ${renderComments(post)}
            <div class="comment-input">
                <input type="text" placeholder="Tulis komentar..." id="commentInput_${post.id}">
                <button class="send-btn" onclick="addComment('${post.id}')">Kirim</button>
            </div>
        </div>
    `;
    return card;
}

function renderComments(post) {
    if (!post.comments || post.comments.length === 0) {
        return '<p><em>Belum ada komentar. Jadi yang pertama!</em></p>';
    }
    let html = '';
    post.comments.forEach(comment => {
        const isLiked = comment.likes && comment.likes.includes(currentUser.uid);
        const likeIcon = isLiked ? '❤️' : '🤍';
        const uname = comment.username || 'Railfans';
        html += `
            <div class="comment-item">
                <div class="avatar">${escapeHTML(uname.charAt(0).toUpperCase())}</div>
                <div class="content">
                    <div class="name">${escapeHTML(uname)}</div>
                    <div class="text">${escapeHTML(comment.text)}</div>
                    <div class="actions">
                        <button onclick="toggleCommentLike('${post.id}', '${comment.id}', this)">${likeIcon} ${(comment.likes || []).length}</button>
                        <button onclick="showReplyInput('${post.id}', '${comment.id}')">💬 Balas</button>
                    </div>
                    ${comment.replies && comment.replies.length > 0 ? renderReplies(post.id, comment) : ''}
                    <div id="replyContainer_${post.id}_${comment.id}"></div>
                </div>
            </div>
        `;
    });
    return html;
}

function renderReplies(postId, comment) {
    let html = '<div class="comment-reply">';
    comment.replies.forEach(reply => {
        const uname = reply.username || 'Railfans';
        html += `
            <div class="comment-item">
                <div class="avatar">${escapeHTML(uname.charAt(0).toUpperCase())}</div>
                <div class="content">
                    <div class="name">${escapeHTML(uname)}</div>
                    <div class="text">${escapeHTML(reply.text)}</div>
                    <div class="actions">
                        <button onclick="toggleCommentLike('${postId}', '${reply.id}', this)">${reply.likes && reply.likes.includes(currentUser.uid) ? '❤️' : '🤍'} ${(reply.likes || []).length}</button>
                    </div>
                </div>
            </div>
        `;
    });
    html += '</div>';
    return html;
}

function toggleCommentSection(postId) {
    const section = document.getElementById(`commentSection_${postId}`);
    if (section) {
        section.style.display = section.style.display === 'none' ? 'block' : 'none';
    }
}

function showReplyInput(postId, commentId) {
    const container = document.getElementById(`replyContainer_${postId}_${commentId}`);
    if (!container) return;
    container.innerHTML = `
        <div class="comment-input-reply">
            <input type="text" placeholder="Balas komentar..." id="replyInput_${postId}_${commentId}">
            <button onclick="addReply('${postId}', '${commentId}')">Kirim</button>
        </div>
    `;
}

function addComment(postId) {
    const input = document.getElementById(`commentInput_${postId}`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) { alert('✏️ Tulis komentar dulu ya!'); return; }
    const comment = {
        id: Date.now().toString(),
        username: currentUserData.name || 'Railfans',
        text: text,
        likes: [],
        replies: [],
        uid: currentUser.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    db.collection('posts').doc(postId).update({
        comments: firebase.firestore.FieldValue.arrayUnion(comment)
    }).then(() => {
        input.value = '';
    }).catch(err => alert('❌ Gagal kirim komentar: ' + err.message));
}

function addReply(postId, commentId) {
    const input = document.getElementById(`replyInput_${postId}_${commentId}`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) { alert('✏️ Tulis balasan dulu ya!'); return; }
    const reply = {
        id: Date.now().toString(),
        username: currentUserData.name || 'Railfans',
        text: text,
        likes: [],
        uid: currentUser.uid,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    db.collection('posts').doc(postId).get().then(doc => {
        if (!doc.exists) return;
        const post = doc.data();
        const comments = post.comments || [];
        const index = comments.findIndex(c => c.id === commentId);
        if (index === -1) return;
        if (!comments[index].replies) comments[index].replies = [];
        comments[index].replies.push(reply);
        return db.collection('posts').doc(postId).update({ comments: comments });
    }).then(() => {
        input.value = '';
    }).catch(err => alert('❌ Gagal kirim balasan: ' + err.message));
}

function toggleCommentLike(postId, commentId, btn) {
    db.collection('posts').doc(postId).get().then(doc => {
        if (!doc.exists) return;
        const post = doc.data();
        const comments = post.comments || [];
        let found = false;
        comments.forEach(c => {
            if (c.id === commentId) {
                found = true;
                if (!c.likes) c.likes = [];
                const idx = c.likes.indexOf(currentUser.uid);
                if (idx > -1) c.likes.splice(idx, 1);
                else c.likes.push(currentUser.uid);
            }
            if (c.replies) {
                c.replies.forEach(r => {
                    if (r.id === commentId) {
                        found = true;
                        if (!r.likes) r.likes = [];
                        const idx = r.likes.indexOf(currentUser.uid);
                        if (idx > -1) r.likes.splice(idx, 1);
                        else r.likes.push(currentUser.uid);
                    }
                });
            }
        });
        if (found) db.collection('posts').doc(postId).update({ comments: comments });
    });
}

function toggleLike(postId, btn) {
    db.collection('posts').doc(postId).get().then(doc => {
        if (!doc.exists) return;
        const post = doc.data();
        if (!post.likes) post.likes = [];
        const idx = post.likes.indexOf(currentUser.uid);
        if (idx > -1) post.likes.splice(idx, 1);
        else post.likes.push(currentUser.uid);
        return db.collection('posts').doc(postId).update({ likes: post.likes });
    }).catch(err => alert('❌ Gagal like: ' + err.message));
}
let uploadMode = 'photo'; // 'photo' atau 'text'

function setUploadMode(mode) {
    uploadMode = mode;
    const tabPhoto = document.getElementById('modeTabPhoto');
    const tabText = document.getElementById('modeTabText');
    const dropzone = document.getElementById('uploadDropzone');
    const previewContainer = document.getElementById('previewContainer');
    const captionLabel = document.getElementById('captionLabelText');
    const captionInput = document.getElementById('captionInput');

    if (mode === 'text') {
        tabPhoto.classList.remove('active');
        tabText.classList.add('active');
        dropzone.style.display = 'none';
        previewContainer.style.display = 'none';
        captionLabel.textContent = 'Tulis Status';
        captionInput.placeholder = 'Lagi mikir apa soal kereta nih?';
        captionInput.rows = 5;
        document.getElementById('fileInput').value = '';
        uploadedImageData = null;
    } else {
        tabPhoto.classList.add('active');
        tabText.classList.remove('active');
        dropzone.style.display = 'block';
        captionLabel.textContent = 'Caption / Cerita';
        captionInput.placeholder = 'Ceritakan momen kereta-mu...';
        captionInput.rows = 3;
        if (uploadedImageData) previewContainer.style.display = 'block';
    }
}

function postMoment() {
    if (!currentUser) { alert('🔐 Login dulu ya!'); return; }
    const caption = document.getElementById('captionInput').value.trim();

    if (uploadMode === 'text') {
        // ===== POSTING TEKS (TANPA FOTO) =====
        if (!caption) { alert('✏️ Tulis status dulu bang!'); return; }
        const newPost = {
            uid: currentUser.uid,
            username: currentUserData.name || 'Railfans',
            avatar: currentUserData.avatar || '🚂',
            location: '📍 Stasiun',
            time: new Date().toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            image: null,
            emoji: currentUserData.avatar || '🚂',
            caption: caption,
            postType: 'text',
            likes: [],
            comments: [],
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        db.collection('posts').add(newPost)
            .then(() => {
                document.getElementById('captionInput').value = '';
                alert('🚂 Status berhasil diposting!');
                switchPage('page-feed', document.querySelector('.nav-item[onclick*="page-feed"]'));
            })
            .catch(err => alert('❌ Gagal posting: ' + err.message));
        return;
    }

    // ===== POSTING FOTO (mode lama) =====
    if (!uploadedImageData) { alert('📸 Pilih foto dulu bang!'); return; }
    if (!caption) { alert('✏️ Kasih caption biar momennya lebih bermakna!'); return; }
    const file = document.getElementById('fileInput').files[0];
    if (!file) { alert('📸 Pilih file foto!'); return; }
    const storageRef = storage.ref().child('posts/' + Date.now() + '_' + file.name);
    storageRef.put(file).then(snapshot => snapshot.ref.getDownloadURL())
        .then(imageUrl => {
            const newPost = {
                uid: currentUser.uid,
                username: currentUserData.name || 'Railfans',
                avatar: currentUserData.avatar || '🚂',
                location: '📍 Stasiun',
                time: new Date().toLocaleString('id-ID', { hour: '2-digit', minute: '2-digit' }),
                image: imageUrl,
                emoji: null,
                caption: caption,
                postType: 'photo',
                likes: [],
                comments: [],
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            return db.collection('posts').add(newPost);
        })
        .then(() => {
            document.getElementById('fileInput').value = '';
            document.getElementById('captionInput').value = '';
            document.getElementById('previewContainer').style.display = 'none';
            document.getElementById('uploadDropzone').style.display = 'block';
            uploadedImageData = null;
            alert('🚂 Momen kereta berhasil diunggah!');
            switchPage('page-feed', document.querySelector('.nav-item[onclick*="page-feed"]'));
        })
        .catch(err => alert('❌ Gagal upload: ' + err.message));
}

function cancelUpload() {
    document.getElementById('fileInput').value = '';
    document.getElementById('captionInput').value = '';
    document.getElementById('previewContainer').style.display = 'none';
    document.getElementById('uploadDropzone').style.display = 'block';
    uploadedImageData = null;
    setUploadMode('photo');
}

function deletePost(postId) {
    if (!confirm('🗑️ Yakin mau hapus momen ini?')) return;
    db.collection('posts').doc(postId).delete().then(() => {
        alert('✅ Postingan dihapus!');
    }).catch(err => alert('❌ Gagal hapus: ' + err.message));
}

function clearAllPosts() {
    if (!confirm('🗑️ Yakin mau hapus SEMUA postingan?')) return;
    db.collection('posts').get().then(snapshot => {
        const batch = db.batch();
        snapshot.forEach(doc => batch.delete(doc.ref));
        return batch.commit();
    }).then(() => alert('✅ Semua postingan dihapus!'))
      .catch(err => alert('❌ Gagal hapus: ' + err.message));
}

function updatePostCount(count) {
    const badge = document.getElementById('postCount');
    if (badge) badge.textContent = count || 0;
}
function updateProfileStats(count) {
    const el = document.getElementById('postCountProfile');
    if (el) el.textContent = count || 0;
}

function renderProfileGrid(posts) {
    const grid = document.getElementById('profileGrid');
    if (!grid) return;
    if (!posts || posts.length === 0) {
        grid.innerHTML = '<div style="grid-column:1/4; text-align:center; color:#999; padding:40px 0;">Belum ada postingan</div>';
        return;
    }
    const allPosts = [...posts].reverse();
    let html = '';
    allPosts.forEach(post => {
        const isImage = post.image && post.image.startsWith('http');
        const safeCaption = escapeHTML(post.caption || '').replace(/'/g, "\\'");
        html += `
            <div class="profile-grid-item" onclick="alert('Lihat postingan ${safeCaption}')">
                ${isImage ? `<img src="${post.image}" alt="post">` : escapeHTML(post.emoji || '🚂')}
            </div>
        `;
    });
    grid.innerHTML = html;
}

function openEditProfile() {
    if (!currentUser) { alert('🔐 Login dulu!'); return; }
    document.getElementById('editName').value = currentUserData.name || '';
    document.getElementById('editBio').value = currentUserData.bio || '';
    document.getElementById('editAvatarEmoji').value = currentUserData.avatar || '🚂';
    switchPage('page-editprofile', null);
}

function saveProfile() {
    const name = document.getElementById('editName').value.trim() || 'Railfans';
    const bio = document.getElementById('editBio').value.trim() || '📷 Railfans | Pecinta kereta api';
    const avatar = document.getElementById('editAvatarEmoji').value.trim() || '🚂';
    const nameLower = name.toLowerCase();
    db.collection('users').doc(currentUser.uid).update({ name, nameLower, bio, avatar })
        .then(() => {
            currentUserData.name = name;
            currentUserData.nameLower = nameLower;
            currentUserData.bio = bio;
            currentUserData.avatar = avatar;
            updateProfileUI();
            alert('✅ Profil berhasil diperbarui!');
            switchPage('page-profile', document.querySelector('.nav-item[onclick*="page-profile"]'));
        })
        .catch(err => alert('❌ Gagal update: ' + err.message));
}
function cancelEditProfile() {
    switchPage('page-profile', document.querySelector('.nav-item[onclick*="page-profile"]'));
}

function previewAvatarPhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        avatarImageData = e.target.result;
        const preview = document.getElementById('editAvatarPreview');
        const emoji = document.getElementById('editAvatarEmoji');
        const img = document.getElementById('editAvatarImage');
        if (img) {
            img.style.display = 'block';
            img.src = avatarImageData;
            emoji.style.display = 'none';
        }
    };
    reader.readAsDataURL(file);
}
// ===== SEARCH =====
const dummyUsers = [
    { name: 'Railfan_Jogja', bio: '📷 Railfans | Jogja 🚂', avatar: '🚂' },
    { name: 'Bang_Rail', bio: 'Pecinta kereta api | Jakarta', avatar: '🚆' },
    { name: 'Solo_Fan', bio: 'Railfans Solo | CC206 lover', avatar: '🔥' },
    { name: 'Argo_Fan', bio: 'Argo fanboy | Bandung', avatar: '🚅' }
];
// ===== SEARCH USERS (DARI FIRESTORE, case-insensitive) =====
function searchUsers() {
    const query = document.getElementById('searchInput').value.trim().toLowerCase();
    const results = document.getElementById('searchResults');
    if (!query) {
        results.innerHTML = '<div class="search-empty">🔎 Cari railfans lain di sini</div>';
        return;
    }

    function renderResults(usersFound) {
        const seen = new Set();
        const filtered = usersFound.filter(u => {
            if (u.uid === currentUser.uid) return false;
            if (seen.has(u.uid)) return false;
            seen.add(u.uid);
            return true;
        });
        if (filtered.length === 0) {
            results.innerHTML = '<div class="search-empty">❌ Railfans tidak ditemukan</div>';
            return;
        }
        let html = '';
        filtered.forEach(userData => {
            const uid = userData.uid;
            html += `
                <div class="search-result-item">
                    <div class="avatar">${escapeHTML(userData.avatar || '🚂')}</div>
                    <div class="info">
                        <div class="name">${escapeHTML(userData.name || 'Railfans')}</div>
                        <div class="bio">${escapeHTML(userData.bio || '📷 Railfans | Pecinta kereta api')}</div>
                    </div>
                    <div class="search-result-actions">
                        <button class="follow-btn" onclick="event.stopPropagation(); alert('✅ Follow ${escapeHTML(userData.name || 'Railfans')}')">Follow</button>
                        <button class="chat-btn" onclick="event.stopPropagation(); startChatWith('${uid}')">💬 Chat</button>
                    </div>
                </div>
            `;
        });
        results.innerHTML = html;
    }

    db.collection('users')
        .orderBy('nameLower')
        .startAt(query)
        .endAt(query + '\uf8ff')
        .get()
        .then(snapshot => {
            const fromIndexed = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                data.uid = doc.id;
                fromIndexed.push(data);
            });

            db.collection('users').get().then(allSnapshot => {
                const fromClientFilter = [];
                allSnapshot.forEach(doc => {
                    const data = doc.data();
                    const name = (data.name || '').toLowerCase();
                    if (name.includes(query)) {
                        data.uid = doc.id;
                        fromClientFilter.push(data);
                    }
                });
                renderResults([...fromIndexed, ...fromClientFilter]);
            }).catch(() => {
                renderResults(fromIndexed);
            });
        })
        .catch(err => {
            console.error('Error searching users (indexed query):', err);
            db.collection('users').get().then(allSnapshot => {
                const fromClientFilter = [];
                allSnapshot.forEach(doc => {
                    const data = doc.data();
                    const name = (data.name || '').toLowerCase();
                    if (name.includes(query)) {
                        data.uid = doc.id;
                        fromClientFilter.push(data);
                    }
                });
                renderResults(fromClientFilter);
            }).catch(err2 => {
                console.error('Error searching users (fallback):', err2);
                results.innerHTML = '<div class="search-empty">❌ Gagal mencari user. Coba lagi.</div>';
            });
        });
}

function switchPage(pageId, navBtn) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(pageId).classList.add('active');
    if (navBtn) {
        document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
        navBtn.classList.add('active');
    }
}

function toggleProfileMenu() {
    const dropdown = document.getElementById('profileMenuDropdown');
    if (!dropdown) return;
    dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
}
document.addEventListener('click', function(e) {
    const dropdown = document.getElementById('profileMenuDropdown');
    const toggleBtn = document.querySelector('.profile-menu-toggle');
    if (dropdown && toggleBtn && !toggleBtn.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = 'none';
    }
});

function toggleDarkMode(isDark) {
    document.body.classList.toggle('dark-theme', isDark);
    localStorage.setItem('railfans_theme', isDark ? 'dark' : 'light');
}
function loadTheme() {
    const theme = localStorage.getItem('railfans_theme');
    if (theme === 'dark') {
        document.body.classList.add('dark-theme');
        const toggle = document.getElementById('darkModeToggle');
        if (toggle) toggle.checked = true;
    }
}

document.addEventListener('DOMContentLoaded', function() {
    loadTheme();
    const fileInput = document.getElementById('fileInput');
    if (fileInput) {
        fileInput.addEventListener('change', function(e) {
            const file = this.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(event) {
                uploadedImageData = event.target.result;
                const container = document.getElementById('previewContainer');
                container.style.display = 'block';
                container.innerHTML = `<img src="${uploadedImageData}" alt="Preview">`;
                document.getElementById('uploadDropzone').style.display = 'none';
            };
            reader.readAsDataURL(file);
        });
    }
    const messageInput = document.getElementById('messageInput');
    if (messageInput) {
        messageInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') sendMessage();
        });
    }
});

setTimeout(() => {
    alert('🚂 Railfans.id v3.0 (Firebase)\n\n✨ Fitur:\n- Login/Register terpisah\n- Postingan di cloud\n- Like & Komentar real-time\n- Upload foto ke Storage');
}, 500);
// ============================================================
// FUNGSI CHAT
// ============================================================

let currentChatId = null;
let currentChatPartnerId = null;
let messagesUnsubscribe = null;

// ===== BADGE JUMLAH CHAT BELUM DIBACA (di nav bawah) =====
function listenUnreadBadge() {
    if (!currentUser) return;
    if (unsubscribeUnreadBadge) { unsubscribeUnreadBadge(); unsubscribeUnreadBadge = null; }
    unsubscribeUnreadBadge = db.collection('chats')
        .where('participants', 'array-contains', currentUser.uid)
        .onSnapshot(snapshot => {
            let unreadCount = 0;
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.unreadBy && data.unreadBy.includes(currentUser.uid)) {
                    unreadCount++;
                }
            });
            updateChatBadge(unreadCount);
        }, err => {
            console.error('Gagal hitung badge unread:', err);
        });
}

function updateChatBadge(count) {
    const badge = document.querySelector('.nav-item .badge');
    if (!badge) return;
    if (count > 0) {
        badge.textContent = count;
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
    }
}

// ===== LOAD DAFTAR CHAT =====
function loadChats() {
    if (!currentUser) return;
    const chatList = document.querySelector('.chat-list');
    if (!chatList) return;

    db.collection('chats')
        .where('participants', 'array-contains', currentUser.uid)
        .onSnapshot(snapshot => {
            if (snapshot.empty) {
                chatList.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">Belum ada chat. Mulai chat dari profil pengguna!</p>';
                return;
            }

            const chatDocs = [];
            snapshot.forEach(doc => {
                const data = doc.data();
                const chatId = doc.id;
                const partnerId = data.participants.find(id => id !== currentUser.uid);
                chatDocs.push({ chatId, partnerId, data });
            });

            chatDocs.sort((a, b) => {
                const ta = a.data.lastUpdated && a.data.lastUpdated.toMillis ? a.data.lastUpdated.toMillis() : 0;
                const tb = b.data.lastUpdated && b.data.lastUpdated.toMillis ? b.data.lastUpdated.toMillis() : 0;
                return tb - ta;
            });

            Promise.all(chatDocs.map(c =>
                db.collection('users').doc(c.partnerId).get().then(userDoc => ({
                    ...c,
                    userData: userDoc.exists ? userDoc.data() : null
                }))
            )).then(results => {
                chatList.innerHTML = '';
                results.forEach(({ chatId, partnerId, data, userData }) => {
                    if (!userData) return;
                    const lastMsg = data.lastMessage || { text: 'Mulai chat...', senderId: '' };
                    const isMyMsg = lastMsg.senderId === currentUser.uid;
                    const msgPreview = isMyMsg ? `Kamu: ${lastMsg.text}` : lastMsg.text;
                    const time = lastMsg.timestamp ? new Date(lastMsg.timestamp.toDate()).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '';

                    const chatItem = document.createElement('div');
                    chatItem.className = 'chat-item';
                    chatItem.onclick = () => openChat(chatId, partnerId, userData.name || 'Railfans');
                    chatItem.innerHTML = `
                        <div class="chat-avatar" style="background:#cc5500;">${escapeHTML(userData.name ? userData.name.charAt(0).toUpperCase() : '?')}</div>
                        <div class="chat-info">
                            <span class="name">${escapeHTML(userData.name || 'Railfans')}</span>
                            <span class="last-msg">${escapeHTML(msgPreview)}</span>
                        </div>
                        <span class="chat-time">${time}</span>
                    `;
                    chatList.appendChild(chatItem);
                });
                if (chatList.children.length === 0) {
                    chatList.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">Belum ada chat. Mulai chat dari profil pengguna!</p>';
                }
            });
        }, err => {
            console.error('Gagal load chats:', err);
            chatList.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">❌ Gagal memuat chat: ' + escapeHTML(err.message) + '</p>';
        });
}

// ===== BUKA CHAT =====
function openChat(chatId, partnerId, partnerName) {
    currentChatId = chatId;
    currentChatPartnerId = partnerId;
    document.getElementById('chatPartnerName').textContent = partnerName || 'Railfans';
    switchPage('page-chat-detail');
    loadMessages(chatId);
    markChatAsRead(chatId);
}

// ===== TANDAI CHAT SUDAH DIBACA =====
function markChatAsRead(chatId) {
    db.collection('chats').doc(chatId).update({
        unreadBy: firebase.firestore.FieldValue.arrayRemove(currentUser.uid)
    }).catch(err => console.error('Gagal tandai chat sudah dibaca:', err));
}

// ===== LOAD PESAN =====
function loadMessages(chatId) {
    const container = document.getElementById('messageContainer');
    if (!container) return;
    if (messagesUnsubscribe) {
        messagesUnsubscribe();
        messagesUnsubscribe = null;
    }
    container.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">Loading pesan...</p>';

    messagesUnsubscribe = db.collection('chats')
        .doc(chatId)
        .collection('messages')
        .orderBy('timestamp', 'asc')
        .onSnapshot(snapshot => {
            container.innerHTML = '';
            if (snapshot.empty) {
                container.innerHTML = '<p style="text-align:center;color:#999;padding:20px;">Belum ada pesan. Kirim pesan pertama!</p>';
                return;
            }
            snapshot.forEach(doc => {
                const msg = doc.data();
                const isMine = msg.senderId === currentUser.uid;
                const msgDiv = document.createElement('div');
                msgDiv.className = `message-bubble ${isMine ? 'mine' : 'theirs'}`;
                msgDiv.innerHTML = `
                    <div class="message-text">${escapeHTML(msg.text)}</div>
                    <span class="message-time">${msg.timestamp ? new Date(msg.timestamp.toDate()).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''}</span>
                `;
                container.appendChild(msgDiv);
            });
            container.scrollTop = container.scrollHeight;
        });
}

// ===== KIRIM PESAN =====
function sendMessage() {
    if (!currentChatId) {
        alert('Pilih chat dulu!');
        return;
    }
    const input = document.getElementById('messageInput');
    const text = input.value.trim();
    if (!text) return;

    const message = {
        senderId: currentUser.uid,
        text: text,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };

    db.collection('chats').doc(currentChatId).collection('messages').add(message)
        .then(() => {
            return db.collection('chats').doc(currentChatId).update({
                lastMessage: { text: text, senderId: currentUser.uid, timestamp: firebase.firestore.FieldValue.serverTimestamp() },
                lastUpdated: firebase.firestore.FieldValue.serverTimestamp(),
                unreadBy: [currentChatPartnerId]
            });
        })
        .then(() => {
            input.value = '';
        })
        .catch(err => alert('❌ Gagal kirim pesan: ' + err.message));
}

// ===== MULAI CHAT BARU (Dari Search) =====
function startChatWith(partnerId) {
    if (partnerId === currentUser.uid) {
        alert('Tidak bisa chat dengan diri sendiri!');
        return;
    }
    db.collection('chats')
        .where('participants', 'array-contains', currentUser.uid)
        .get()
        .then(snapshot => {
            let existingChat = null;
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.participants.includes(partnerId)) {
                    existingChat = { id: doc.id, ...data };
                }
            });
            if (existingChat) {
                db.collection('users').doc(partnerId).get().then(userDoc => {
                    const name = userDoc.exists ? userDoc.data().name : 'Railfans';
                    openChat(existingChat.id, partnerId, name);
                });
            } else {
                const newChat = {
                    participants: [currentUser.uid, partnerId],
                    lastMessage: { text: 'Mulai chat...', senderId: '', timestamp: firebase.firestore.FieldValue.serverTimestamp() },
                    lastUpdated: firebase.firestore.FieldValue.serverTimestamp(),
                    unreadBy: []
                };
                db.collection('chats').add(newChat)
                    .then(docRef => {
                        db.collection('users').doc(partnerId).get().then(userDoc => {
                            const name = userDoc.exists ? userDoc.data().name : 'Railfans';
                            openChat(docRef.id, partnerId, name);
                        });
                    })
                    .catch(err => alert('❌ Gagal membuat chat: ' + err.message));
            }
        });
}

// ===== OVERRIDE SWITCH PAGE UNTUK MEMBERSIHKAN LISTENER =====
const originalSwitchPage = switchPage;
switchPage = function(pageId, navBtn) {
    if (pageId !== 'page-chat-detail') {
        if (messagesUnsubscribe) {
            messagesUnsubscribe();
            messagesUnsubscribe = null;
        }
    }
    originalSwitchPage(pageId, navBtn);
    if (pageId === 'page-chat') {
        loadChats();
    }
};