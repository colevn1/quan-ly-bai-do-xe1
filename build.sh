#!/usr/bin/env bash
# Ghép các phần trong src/ thành một file index.html duy nhất.
# Thứ tự file JS quan trọng: cả bốn file nằm chung một hàm, file 4 là phần kết thúc.
set -euo pipefail
cd "$(dirname "$0")"
cat src/head.html src/1-nen-tang.js src/2-van-hanh.js src/3-quan-ly.js src/4-ca-bao-cao-nguoi-dung.js src/tail.html > index.html
echo "Đã tạo index.html ($(wc -c < index.html) byte)"
