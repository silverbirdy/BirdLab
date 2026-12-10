"""Generate the bilingual public catalog using only the Python standard library."""
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import shutil
from urllib.parse import quote

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
ORIGIN = "https://birdlab.net"
LANGS = ("ko", "en")
BASE = {"ko": "/apps/", "en": "/apps/en/"}
COPY = {
    "ko": {
        "directory": "앱 모아보기", "headline": "BirdLab 앱 모아보기",
        "description": "BirdLab이 만든 웹 도구, Android 앱, 토스 미니앱을 한곳에서 찾아보세요.",
        "web": "웹 도구", "android": "Android 앱", "toss": "토스 미니앱",
        "web_intro": "브라우저에서 바로 열 수 있습니다.",
        "android_intro": "Google Play에서 제공되는 앱입니다. 설치 가능 여부는 기기와 지역에 따라 다를 수 있습니다.",
        "toss_intro": "토스 앱에서 ‘전체’ 탭을 연 뒤 목록에 나온 이름으로 검색하세요.",
        "guide": "사용 가이드", "guides": "사용 가이드", "open": "웹에서 열기",
        "store": "Google Play에서 보기", "site": "공식 앱 사이트", "start": "사용 방법",
        "search": "이름이나 용도로 앱 찾기", "results": "검색 결과 {count}개",
        "empty": "해당하는 앱이 없습니다.", "reset": "검색 지우기", "copy": "토스 검색 이름 복사",
        "toss_open": "토스에서 열기", "copied": "이름을 복사했습니다.", "copy_error": "이름을 선택해 복사하세요.",
        "more": "다른 앱 찾아보기", "skip": "본문으로 이동", "home": "스튜디오", "support": "문의", "crumb": "현재 위치",
        "nav": "주 메뉴", "jump": "플랫폼으로 이동", "other": "English",
    },
    "en": {
        "directory": "Apps", "headline": "Apps from BirdLab",
        "description": "Find browser tools, Android apps and Korean Toss mini apps made by BirdLab.",
        "web": "Web tools", "android": "Android apps", "toss": "Toss mini apps",
        "web_intro": "Open these tools directly in your browser.",
        "android_intro": "These apps are listed on Google Play. Availability can vary by device and region.",
        "toss_intro": "These mini apps are in Korean. Open the Toss app and search for the Korean name shown below.",
        "guide": "Read the guide", "guides": "Guides", "open": "Open web app",
        "store": "View on Google Play", "site": "Official app site", "start": "How to get started",
        "search": "Find an app by name or purpose", "results": "Matching entries: {count}",
        "empty": "No apps match your search.", "reset": "Clear search", "copy": "Copy Toss search name",
        "toss_open": "Open in Toss", "copied": "Name copied.", "copy_error": "Select the name to copy it.",
        "more": "Browse more apps", "skip": "Skip to content", "home": "Studio", "support": "Contact", "crumb": "Breadcrumb",
        "nav": "Main navigation", "jump": "Browse by platform", "other": "한국어",
    },
}
GROUPS = {"게임": "Games", "금융": "Finance", "학습": "Learning", "생활": "Everyday"}
PAGES = {}


def read(name):
    return json.loads((SOURCE / name).read_text(encoding="utf-8"))


def path_for(lang, slug=""):
    return BASE[lang] + (f"{slug}/" if slug else "")


def anchor(url, label, attrs=""):
    return f'<a href="{escape(url, quote=True)}"{attrs}>{escape(label)}</a>'


def write(relative, content):
    file = ROOT / relative.lstrip("/")
    file.parent.mkdir(parents=True, exist_ok=True)
    file.write_text(content, encoding="utf-8")


def asset_url(name):
    version = sha256((SOURCE / name).read_bytes()).hexdigest()[:12]
    return f"/apps/assets/{name}?v={version}"


def render(lang, slug, title, description, body, structured, extra_script=""):
    ui = COPY[lang]
    location = path_for(lang, slug)
    if location in PAGES:
        raise ValueError(f"Duplicate catalog route: {location}")
    canonical = ORIGIN + location
    other = "en" if lang == "ko" else "ko"
    alternate = path_for(other, slug)
    alternatives = "".join(
        f'<link rel="alternate" hreflang="{locale}" href="{ORIGIN}{path_for(target, slug)}">\n'
        for locale, target in (("ko", "ko"), ("en", "en"), ("x-default", "ko"))
    )
    if slug == "point-farm":
        extra_script += f'<link rel="stylesheet" href="{asset_url("farm.css")}">\n'
    share_name = f"{slug}-share.jpg" if (SOURCE / "media" / f"{slug}-share.jpg").exists() else "share.png"
    share = f"{ORIGIN}/apps/assets/{share_name}"
    og_image = (f'<meta property="og:image" content="{share}">'
                f'<meta property="og:image:alt" content="{escape(title, quote=True)}">'
                '<meta property="og:image:width" content="1200">'
                '<meta property="og:image:height" content="630">'
                '<meta name="twitter:card" content="summary_large_image">')
    schema = json.dumps(
        {"@context": "https://schema.org", "@graph": structured}, ensure_ascii=False
    ).replace("<", "\\u003c")
    current_page = ' aria-current="page"' if not slug else ""
    doc = f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)}</title>
<meta name="description" content="{escape(description, quote=True)}">
<link rel="canonical" href="{canonical}">
{alternatives}<meta property="og:type" content="website">
<meta property="og:site_name" content="BirdLab">
<meta property="og:locale" content="{lang}_{'KR' if lang == 'ko' else 'US'}">
<meta property="og:title" content="{escape(title, quote=True)}">
<meta property="og:description" content="{escape(description, quote=True)}">
<meta property="og:url" content="{canonical}">
{og_image}
{extra_script}<link rel="stylesheet" href="{asset_url("site.css")}">
<link rel="icon" href="/apps/assets/icon.png">
<script type="application/ld+json">{schema}</script>
</head>
<body>
<a class="skip" href="#main">{ui['skip']}</a>
<header class="site-header"><div class="shell bar">
<a class="brand" href="/">BirdLab</a>
<nav aria-label="{ui['nav']}">{anchor(BASE[lang], ui['directory'], current_page)}
{anchor(alternate, ui['other'], f' lang="{other}" hreflang="{other}"')}</nav>
</div></header>
<main id="main" class="shell" tabindex="-1">{body}</main>
<footer class="shell site-footer"><div class="bar"><small>© BirdLab · Seoul</small>
<nav class="footer-links" aria-label="{ui['support']}">{anchor('/', ui['home'])}
{anchor('mailto:hello@birdlab.net', ui['support'])}</nav></div></footer>
</body>
</html>
"""
    PAGES[location] = doc


def app_url(app, lang):
    return app.get("url", {}).get(lang, "https://" + app["domain"] + "/")


def play_link(url, slug):
    attribution = quote(f"utm_source=birdlab&utm_medium=website&utm_campaign=app_catalog&utm_content={slug}")
    return url + "&referrer=" + attribution


def row(name, description, cta=None, lang=None, level="h3"):
    language = f' lang="{lang}"' if lang else ""
    return (f'<li data-app-entry><div{language}><{level} class="row-title">{escape(name)}</{level}>'
            f'<p>{escape(description)}</p></div>{cta or ""}</li>')


def directory(lang, web, android, toss, featured, guides):
    ui = COPY[lang]
    platform_links = "".join(anchor("#" + key, ui[key]) for key in ("web", "android", "toss", "guides"))
    previews = "".join(
        f'<a class="preview" href="{path_for(lang, slug)}" aria-label="{app["name"]} · {app[lang]["label"]}">'
        f'<img src="/apps/assets/{app["media"][0]}" width="{app["media"][1]}" height="{app["media"][2]}" '
        f'alt="{escape(app[lang]["alt"], quote=True)}" decoding="async"><span>{app["name"]} · {app[lang]["label"]}</span></a>'
        for slug, app in featured.items()
    )
    web_rows = "".join(row(
        f"{app['name']} · {app[lang][0]}", app[lang][1],
        anchor(app_url(app, lang), ui["open"], f' aria-label="{app["name"]} · {ui["open"]}"')
    ) for app in web)
    guide_rows = "".join(row(
        guide[lang]["heading"], guide[lang]["description"],
        anchor(path_for(lang, guide["slug"]), ui["guide"],
               f' aria-label="{escape(guide[lang]["heading"], quote=True)} · {ui["guide"]}"')
    ) for guide in guides)
    guide_rows += "".join(row(
        app[lang]["heading"], app[lang]["intro"],
        anchor(path_for(lang, slug), ui["guide"],
               f' aria-label="{app["name"]} · {ui["guide"]}"')
    ) for slug, app in featured.items())
    android_rows = []
    for app in android:
        entry = app.get(lang)
        if not entry:
            continue
        slug = app["slug"]
        name = escape(entry["name"], quote=True)
        link = anchor(play_link(entry["url"], slug), ui["store"], f' aria-label="{name} · {ui["store"]}"')
        if slug in featured:
            guide = anchor(path_for(lang, slug), ui["guide"], f' aria-label="{name} · {ui["guide"]}"')
            link = f'<span class="row-links">{guide}{link}</span>'
        android_rows.append(row(entry["name"], entry["description"], link, entry.get("language")))
    toss_groups = []
    for category, translation in GROUPS.items():
        items = []
        for app in toss:
            if app["category"] != category:
                continue
            name = escape(app["name"], quote=True)
            if app.get("url"):
                link = anchor(app["url"], ui["toss_open"], f' aria-label="{name} · {ui["toss_open"]}"')
                if app.get("guide"):
                    guide_link = anchor(path_for(lang, app["slug"]), ui["guide"], f' aria-label="{name} · {ui["guide"]}"')
                    link = f'<span class="row-links">{guide_link}{link}</span>'
            else:
                link = (f'<button class="copy-name" type="button" hidden data-copy="{name}" '
                        f'aria-label="{name} · {ui["copy"]}">{ui["copy"]}</button>')
            items.append(row(app["name"], app["description"], link, "ko", "p"))
        if items:
            toss_groups.append(f'<div data-app-list><h3 class="group-label">{category if lang == "ko" else translation}</h3>'
                               f'<ul class="rows">{"".join(items)}</ul></div>')
    content = f"""
<section class="hero">
<div class="hero-copy"><h1>{ui['headline']}</h1><p class="lead">{ui['description']}</p>
<nav class="jump" aria-label="{ui['jump']}">{platform_links}</nav>
<form class="app-search" role="search" data-app-search data-results="{ui['results']}"
data-empty="{ui['empty']}" hidden>
<label for="app-query">{ui['search']}</label>
<div class="search-controls"><input id="app-query" type="search" autocomplete="off">
<button type="reset" hidden>{ui['reset']}</button></div>
<p role="status"></p>
</form></div>
<div class="hero-visual">{previews}</div>
</section>
<section class="directory" id="web" data-app-list><header><h2>{ui['web']}</h2><p>{ui['web_intro']}</p></header>
<ul class="rows">{web_rows}</ul></section>
<section class="directory" id="guides" data-app-list><header><h2>{ui['guides']}</h2></header>
<ul class="rows">{guide_rows}</ul></section>
<section class="directory" id="android" data-app-list><header><h2>{ui['android']}</h2><p>{ui['android_intro']}</p></header>
<ul class="rows">{"".join(android_rows)}</ul></section>
<section class="directory" id="toss" data-app-list><header><h2>{ui['toss']}</h2><p>{ui['toss_intro']}</p></header>
<div class="groups">{"".join(toss_groups)}</div>
<p class="visually-hidden" id="copy-status" role="status" data-done="{ui['copied']}" data-error="{ui['copy_error']}"></p></section>
"""
    organization = {"@type": "Organization", "@id": ORIGIN + "/#birdlab", "name": "BirdLab", "url": ORIGIN + "/"}
    schema = {"@type": "CollectionPage", "name": ui["headline"], "inLanguage": lang,
              "url": ORIGIN + BASE[lang], "publisher": {"@id": organization["@id"]}}
    render(lang, "", "BirdLab Apps | Web tools and Android apps" if lang == "en" else ui["headline"], ui["description"],
           content, [organization, schema], f'<script defer src="{asset_url("filter.js")}"></script>\n')


def detail(lang, slug, name, title, description, sections, url, media=None, alt="", site=None, product_url=None, product_description=None, toss_app=False):
    ui = COPY[lang]
    crumbs = [(BASE[lang], ui["directory"]), (path_for(lang, slug), name)]
    crumb_html = (f'<nav aria-label="{ui["crumb"]}"><ol class="crumbs"><li>'
                  f'{anchor(*crumbs[0])}</li><li aria-current="page">{escape(name)}</li></ol></nav>')
    image = ""
    if media:
        file, width, height = media
        image_class = "detail-art" if site else "detail-art detail-art-wide"
        image = (f'<figure class="{image_class}"><img src="/apps/assets/{file}" width="{width}" height="{height}" '
                 f'alt="{escape(alt, quote=True)}" decoding="async"></figure>')
    steps = "".join(f'<section><h3>{escape(heading)}</h3><p>{escape(body)}</p></section>'
                    for heading, body in sections)
    primary_label = f'{name} · {ui["open"]}'
    if site:
        primary_label = ui["store"]
    if toss_app:
        primary_label = ui["toss_open"]
    actions = anchor(url, primary_label, ' class="primary"')
    if site:
        actions += anchor(site, ui["site"], ' class="secondary"')
    actions += anchor("#steps", ui["start"], ' class="secondary"')
    content = f"""
{crumb_html}<article class="detail"><div class="detail-top">
<div><p class="eyebrow">{escape(name)}</p><h1>{escape(title)}</h1>
<p class="lead">{escape(description)}</p><div class="actions">{actions}</div></div>
{image}</div><section class="steps" id="steps"><h2>{ui['start']}</h2>{steps}
<div class="actions">{anchor(url, primary_label, ' class="primary"')}
{anchor(BASE[lang] + '#guides', ui['more'], ' class="secondary"')}</div></section>
</article>
"""
    if slug == "point-farm":
        art_alt = "텃밭 저금에서 토마토와 가지가 자란 수확 직전의 게임 화면" if lang == "ko" else "A ripe crop of tomatoes and eggplants in Point Farm"
        screen_alt = ("씨앗 받기와 포인트 교환 메뉴가 보이는 텃밭 저금 플레이 화면" if lang == "ko"
                      else "Point Farm gameplay showing seed collection and the points exchange menu")
        caption = ("실제 앱 화면 예시. 현재 포인트 교환 조건은 앱에서 확인하세요." if lang == "ko"
                   else "Example gameplay. Check the app for current points exchange terms.")
        harvest_caption = "수확 직전의 텃밭 화면" if lang == "ko" else "Crops ready to harvest"
        platform = "토스 미니게임" if lang == "ko" else "Korean mini game in Toss"
        fallback = ("링크가 열리지 않으면 토스 앱에서 ‘텃밭 저금’을 찾아보세요." if lang == "ko"
                    else "If the link does not open, search for 텃밭 저금 in the Toss app.")
        phone = "휴대폰으로 스캔" if lang == "ko" else "Scan on phone"
        qr_alt = "휴대폰으로 텃밭 저금을 여는 토스 QR 코드" if lang == "ko" else "QR code that opens Point Farm in Toss"
        policy_label = "개인정보·이용 안내" if lang == "ko" else "Privacy information"
        open_app = anchor(url, ui["toss_open"], ' class="primary"')
        content = f"""
{crumb_html}<article class="farm-page">
<section class="farm-hero">
<div><p class="eyebrow">{platform}</p>
<h1 lang="ko">{escape(name)}</h1><p class="farm-subtitle">{escape(title)}</p>
<p class="lead">{escape(description)}</p>
<div class="farm-launch"><div>
<div class="actions">{open_app}{anchor("#steps", ui["start"], ' class="secondary"')}</div>
<p class="farm-fallback">{fallback}</p></div>
<figure class="farm-qr"><img src="/apps/assets/point-farm-qr.png"
width="132" height="132" alt="{qr_alt}"><figcaption>{phone}</figcaption></figure></div></div>
<figure class="farm-field"><img class="farm-art" src="/apps/assets/point-farm-harvest.webp" width="336" height="279"
alt="{art_alt}" decoding="async"><figcaption>{harvest_caption}</figcaption></figure>
</section>
<section class="farm-steps" id="steps">
<div class="farm-guide"><h2>{ui["start"]}</h2><div class="steps">{steps}</div></div>
<figure class="farm-screen"><img src="/apps/assets/point-farm-game.webp" width="398" height="735"
alt="{screen_alt}" loading="lazy" decoding="async"><figcaption>{caption}</figcaption></figure>
<div class="farm-finish"><div class="actions">{open_app}
{anchor("/privacy/point-farm/", policy_label, ' class="secondary farm-policy"')}</div>
<p>{fallback}</p></div></section></article>
"""
    canonical = ORIGIN + path_for(lang, slug)
    application = {
        "@type": "SoftwareApplication" if site else ["SoftwareApplication", "WebApplication"],
        "@id": canonical + "#app", "name": name, "description": product_description or description,
        "url": site or product_url, "operatingSystem": "Android" if site else "Any",
        "applicationCategory": "UtilitiesApplication",
        "publisher": {"@type": "Organization", "name": "BirdLab", "url": ORIGIN + "/"},
    }
    if toss_app:
        application.update({"@type": "MobileApplication", "operatingSystem": "Android, iOS",
                            "applicationCategory": "GameApplication"})
    elif site:
        application["installUrl"] = product_url
    else:
        application["offers"] = {"@type": "Offer", "price": 0, "priceCurrency": "USD"}
    article = {"@type": "Article", "headline": title, "description": description,
               "inLanguage": lang, "mainEntityOfPage": canonical, "about": {"@id": application["@id"]},
               "author": application["publisher"],
               "image": ORIGIN + ("/apps/assets/point-farm-share.jpg" if slug == "point-farm" else "/apps/assets/share.png")}
    breadcrumb = {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": label, "item": ORIGIN + path}
        for i, (path, label) in enumerate(crumbs, start=1)
    ]}
    page_title = f"{name} | {title}" if toss_app else f"{title} | {name} · BirdLab"
    render(lang, slug, page_title, description, content,
           [article, application, breadcrumb])


def main():
    web, android, toss, featured, guides = (read(name) for name in (
        "web.json", "android.json", "toss.json", "featured.json", "guides.json"
    ))
    slug_groups = [[app["slug"] for app in group] for group in (web, android, toss, guides)]
    for slugs in [*slug_groups, list(featured)]:
        valid = all(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug) for slug in slugs)
        if not valid or len(slugs) != len(set(slugs)):
            raise ValueError("Catalog slugs must be valid and unique within each dataset")
    toss_guides = [app for app in toss if app.get("guide")]
    detailed_slugs = [*featured, *(guide["slug"] for guide in guides), *(app["slug"] for app in toss_guides)]
    if len(detailed_slugs) != len(set(detailed_slugs)):
        raise ValueError("Featured apps and guides must use distinct generated routes")
    web_apps = {app["slug"]: app for app in web}
    android_apps = {app["slug"]: app for app in android}
    for lang in LANGS:
        directory(lang, web, android, toss, featured, guides)
        for guide in guides:
            slug = guide["slug"]
            copy = guide[lang]
            app = web_apps[slug]
            detail(lang, slug, app["name"], copy["heading"], copy["description"],
                   [(item["heading"], item["body"]) for item in copy["sections"]],
                   app.get("guide_url", {}).get(lang, app_url(app, lang)),
                   media=guide.get("media"), alt=copy.get("alt", ""),
                   product_url=app_url(app, lang), product_description=app[lang][1])
        for slug, app in featured.items():
            copy = app[lang]
            entry = android_apps[slug][lang]
            url = play_link(entry["url"], slug)
            detail(lang, slug, app["name"], copy["heading"], copy["intro"], copy["steps"],
                   url, app["media"], copy["alt"], app["site"], entry["url"], entry["description"])
        for app in toss_guides:
            copy = app["guide"][lang]
            detail(lang, app["slug"], app["name"], copy["heading"], copy["description"], copy["steps"],
                   app["url"], product_url=app["url"], product_description=copy["description"], toss_app=True)
    for stale in (ROOT / "apps").glob("**/index.html"):
        if "/" + stale.parent.relative_to(ROOT).as_posix() + "/" not in PAGES:
            raise ValueError(f"Retired route needs an explicit migration: {stale.relative_to(ROOT)}")
    for page, doc in PAGES.items():
        write(page + "index.html", doc)
    for file in (SOURCE / "media").iterdir():
        if file.suffix in {".webp", ".png", ".jpg"}:
            target = ROOT / "apps" / "assets" / file.name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(file, target)
    for asset in ("site.css", "farm.css", "filter.js"):
        shutil.copyfile(SOURCE / asset, ROOT / "apps" / "assets" / asset)
    sitemap = "".join(f"  <url><loc>{ORIGIN}{path}</loc></url>\n" for path in ["/", *sorted(PAGES)])
    write("/sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n'
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + sitemap + "</urlset>\n")
    print(f"Built {len(PAGES)} catalog pages and a sitemap for {len(PAGES) + 1} canonical URLs.")


if __name__ == "__main__":
    main()
