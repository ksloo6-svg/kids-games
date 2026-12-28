"""화면에 쓰는 글자만 담은 작은 글꼴 만들기 (구글 폰트, 둘 다 SIL OFL 1.1).
   python tools/font.py — index.html과 js의 글자를 모아 font/race.woff2(Black Han Sans), font/num.woff2(Kanit 900 기울임)를 다시 받는다.
   화면 문구를 바꾸면 꼭 다시 돌릴 것. 빠진 글자는 기본 글꼴로 보인다."""
import glob,os,re,urllib.parse,urllib.request
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
ASCII=''.join(chr(c) for c in range(32,127))
def strip(t): return re.sub(r'/\*.*?\*/|<!--.*?-->|(?<![:"\'])//[^\n]*','',t,flags=re.S)  # 주석은 뺀다
text=''.join(strip(open(f,encoding='utf-8').read()) for f in [D+'/index.html']+glob.glob(D+'/js/*.js'))
han=''.join(sorted(set(re.findall('[가-힣]',text))))
def get(fam,chars,out):
    u='https://fonts.googleapis.com/css2?family='+urllib.parse.quote(fam,safe=':@,;+')+'&display=block&text='+urllib.parse.quote(chars)
    css=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA})).read().decode()
    d=urllib.request.urlopen(urllib.request.Request(re.search(r'url\((https://[^)]+)\)',css)[1],headers={'User-Agent':UA})).read()
    open(f'{D}/font/{out}.woff2','wb').write(d); print(out,len(d),'바이트',len(chars),'글자')
print(han); get('Black Han Sans',han+ASCII,'race'); get('Kanit:ital,wght@1,900',ASCII,'num')
