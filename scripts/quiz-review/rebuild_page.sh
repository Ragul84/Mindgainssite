#!/bin/sh
# Rebuild a quiz page from its bank and replace the old total in its "Question 1 / N" and title/meta counts.
# Usage: sh rebuild_page.sh <set> <page dir>
s=$1; f=$2/index.html
old=$(grep -oE 'Question 1 / [0-9]+' $f | grep -oE '[0-9]+$')
node scripts/build-static-seo-content.cjs assets/quiz-data/$s.json >/dev/null
n=$(grep -oE '<b>[0-9,]+</b> in the full set' $f | grep -oE '[0-9]+' | head -1)
oc=$(python -c "print(f'{$old:,}')")
sed -i "s#Question 1 / $old#Question 1 / $n#; s/$oc \(Questions\|questions\|free\|MCQ\|practice\|Free\)/$n \1/g; s/Practice $oc /Practice $n /g; s/— $oc /— $n /g" $f
echo "$s: $old -> $n"; grep -oE '<title>[^<]*|"numberOfItems":[0-9]+|Question 1 / [0-9]+' $f; grep -oE "[^>]{0,30}\b$oc\b[^<]{0,20}" $f | head -3
