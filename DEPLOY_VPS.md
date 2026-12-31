# Hướng dẫn chạy & đưa Đại Chiến Meme lên VPS (Node.js thuần 100%)

Server không dùng bất kỳ package `npm` bên ngoài nào — chỉ cần **Node.js 18+** là chạy ngay!

---

## 1. Chạy thử trên máy tính / mạng LAN (cùng Wi-Fi)

Mở terminal tại thư mục game (hoặc bấm đúp **`start_server.bat`**):

```bash
node server/server.js
```

Sau đó mở trình duyệt:
- Máy host: `http://localhost:3000`
- Máy khác / điện thoại cùng Wi-Fi: mở link **`LAN`** hiện trong console (ví dụ `http://192.168.1.10:3000`).
- Kiểm tra server: `http://localhost:3000/api/health`

*(Lưu ý: Mở trực tiếp `index.html` bằng `file://` vẫn chơi được chế độ **Đấu với AI** bình thường.)*

---

## 2. Triển khai lên VPS Ubuntu / Debian

### Bước 1: Cài Node.js & PM2
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2
```

### Bước 2: Upload mã nguồn lên VPS
Upload toàn bộ thư mục game (gồm `index.html`, `preview.html`, `css/`, `js/`, `assets/`, `server/`, `package.json`) lên `/var/www/dai-chien-meme`.

### Bước 3: Chạy server bằng PM2 (tự bật lại khi reboot / lỗi)
```bash
cd /var/www/dai-chien-meme
PORT=3000 pm2 start server/server.js --name meme-pk
pm2 save
pm2 startup
```

Kiểm tra:
```bash
pm2 status
curl http://localhost:3000/api/health
```

### Bước 4: Mở cổng Firewall (nếu dùng IP trực tiếp)
```bash
sudo ufw allow 3000/tcp
```
Lúc này người chơi vào thẳng `http://IP_VPS:3000` để PK Online!

---

## 3. (Khuyên dùng) Gắn Domain + HTTPS/WSS bằng Nginx

Khi có domain (ví dụ `game.tenmien.com`), tạo file `/etc/nginx/sites-available/meme-pk`:

```nginx
server {
    listen 80;
    server_name game.tenmien.com;

    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;
    gzip_min_length 1024;
    tcp_nodelay on;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 86400;
    }
}
```

> **Lưu ý tối ưu giảm lag VPS:** Server hiện chạy mô phỏng `60Hz` nhưng chỉ gửi snapshot nén gọn **`30Hz`** kèm dead-reckoning nội suy `vx/vy` ở client, tự bật `TCP_NODELAY` + `keepAlive`, bỏ qua frame thừa khi TCP buffer chậm (backpressure), nén `gzip` + `ETag/304` cho JS/CSS/HTML và tải lazy spritesheet đổi màu (giảm ~500MB RAM trình duyệt). Tìm trận nhanh chờ người thật 20 giây rồi mới ghép BOT, chỉnh bằng biến môi trường `BOT_MATCH_DELAY_MS=20000`.

Kích hoạt & cài SSL miễn phí:
```bash
sudo ln -s /etc/nginx/sites-available/meme-pk /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d game.tenmien.com
```

Client trong `js/net.js` sẽ **tự động** nâng cấp kết nối lên `wss://game.tenmien.com` khi truy cập bằng HTTPS!
