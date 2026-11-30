/* AI School Python IDE — o'quv ma'lumotlari: darslar, mashqlar, testlar, namunalar, kod to'ldirish ro'yxatlari */
(function () {
  'use strict';
  var R = String.raw;

  /* ---------------- Boshlang'ich fayllar ---------------- */
  var STARTER_FILES = {
    'main.py': R`# AI School Python IDE ga xush kelibsiz!
# Bajarish: Ctrl + Enter  |  Tanlangan qismni bajarish: Ctrl + Shift + Enter

ism = input("Ismingiz nima? ")
yosh = 15
narx = 6.1
faol = True

print("Salom,", ism + "!")
print("Siz", yosh, "yoshdasiz.")

for i in range(1, 6):
    print(i, "x", i, "=", i * i)

mevalar = ["olma", "anor", "uzum"]
talaba = {"ism": ism, "kurs": "Python"}
`,
    'examples/hisob_kitob.py': R`# Matematik amallar va shartlar
a = 17
b = 5
print("Yig'indi:", a + b)
print("Ayirma:", a - b)
print("Ko'paytma:", a * b)
print("Bo'lish:", a / b)
print("Butun bo'lish:", a // b)
print("Qoldiq:", a % b)
print("Daraja:", a ** 2)

if a % 2 == 0:
    print(a, "juft son")
else:
    print(a, "toq son")
`,
    'examples/funksiyalar.py': R`def faktorial(n):
    natija = 1
    for i in range(2, n + 1):
        natija *= i
    return natija

def tub_mi(n):
    if n < 2:
        return False
    for i in range(2, int(n ** 0.5) + 1):
        if n % i == 0:
            return False
    return True

print("5! =", faktorial(5))
print("Tub sonlar:", [x for x in range(2, 30) if tub_mi(x)])
`,
    'examples/grafik.py': R`import matplotlib.pyplot as plt
import numpy as np

x = np.linspace(0, 2 * np.pi, 100)
plt.plot(x, np.sin(x), label="sin(x)")
plt.plot(x, np.cos(x), label="cos(x)")
plt.title("Sinus va kosinus")
plt.legend()
plt.grid(True)
plt.show()
`,
    'examples/pandas_misol.py': R`import pandas as pd

df = pd.DataFrame({
    "ism": ["Ali", "Vali", "Gulnora", "Sardor"],
    "ball": [85, 92, 78, 95],
})
print(df)
print("O'rtacha ball:", df["ball"].mean())
eng_yaxshi = df[df["ball"] == df["ball"].max()]
print(eng_yaxshi)
`
  };

  /* ---------------- Kod to'ldirish ---------------- */
  var KEYWORDS = ['False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield', 'match', 'case'];
  var BUILTINS = ['abs', 'all', 'any', 'bin', 'bool', 'bytes', 'callable', 'chr', 'dict', 'dir', 'divmod', 'enumerate', 'eval', 'filter', 'float', 'format', 'frozenset', 'getattr', 'hasattr', 'hash', 'hex', 'id', 'input', 'int', 'isinstance', 'issubclass', 'iter', 'len', 'list', 'map', 'max', 'min', 'next', 'object', 'oct', 'open', 'ord', 'pow', 'print', 'range', 'repr', 'reversed', 'round', 'set', 'setattr', 'slice', 'sorted', 'str', 'sum', 'super', 'tuple', 'type', 'vars', 'zip', 'Exception', 'ValueError', 'TypeError', 'KeyError', 'IndexError', 'ZeroDivisionError', 'FileNotFoundError', 'NameError', 'AttributeError', 'StopIteration'];
  var SNIPPETS = [
    ['for', 'for ${1:i} in range(${2:10}):\n\t${0:pass}', 'for sikli'],
    ['while', 'while ${1:shart}:\n\t${0:pass}', 'while sikli'],
    ['if', 'if ${1:shart}:\n\t${0:pass}', 'if sharti'],
    ['ifelse', 'if ${1:shart}:\n\t${2:pass}\nelse:\n\t${0:pass}', 'if / else'],
    ['def', 'def ${1:nom}(${2:argumentlar}):\n\t${0:pass}', 'funksiya yaratish'],
    ['class', 'class ${1:Nom}:\n\tdef __init__(self, ${2:argument}):\n\t\tself.${2:argument} = ${2:argument}\n\n\tdef ${3:metod}(self):\n\t\t${0:pass}', 'sinf yaratish'],
    ['try', 'try:\n\t${1:pass}\nexcept ${2:Exception} as xato:\n\t${0:print(xato)}', 'try / except'],
    ['with', 'with open("${1:fayl.txt}", "${2:r}", encoding="utf-8") as f:\n\t${0:matn = f.read()}', 'faylni ochish'],
    ['main', 'def main():\n\t${0:pass}\n\n\nif __name__ == "__main__":\n\tmain()', 'asosiy blok'],
    ['inputint', '${1:son} = int(input("${2:Son kiriting: }"))', 'son kiritish'],
    ['listcomp', '[${1:x} for ${1:x} in ${2:royxat} if ${3:shart}]', 'list comprehension'],
    ['plot', 'import matplotlib.pyplot as plt\n\nplt.plot(${1:x}, ${2:y})\nplt.title("${3:Sarlavha}")\nplt.show()', 'grafik chizish']
  ];
  var MODULES = {
    math: ['pi', 'e', 'sqrt', 'pow', 'floor', 'ceil', 'sin', 'cos', 'tan', 'log', 'log10', 'exp', 'factorial', 'gcd', 'fabs', 'radians', 'degrees', 'hypot', 'isqrt'],
    random: ['random', 'randint', 'choice', 'choices', 'shuffle', 'sample', 'uniform', 'seed', 'randrange'],
    datetime: ['datetime', 'date', 'time', 'timedelta', 'timezone'],
    time: ['time', 'sleep', 'perf_counter', 'strftime', 'localtime'],
    statistics: ['mean', 'median', 'mode', 'stdev', 'variance', 'pstdev'],
    json: ['dumps', 'loads', 'dump', 'load'],
    re: ['search', 'match', 'findall', 'sub', 'split', 'compile', 'fullmatch', 'finditer'],
    collections: ['Counter', 'defaultdict', 'deque', 'OrderedDict', 'namedtuple'],
    itertools: ['permutations', 'combinations', 'product', 'chain', 'count', 'cycle', 'groupby', 'accumulate'],
    np: ['array', 'arange', 'linspace', 'zeros', 'ones', 'mean', 'median', 'std', 'sum', 'sqrt', 'sin', 'cos', 'reshape', 'random', 'dot', 'max', 'min', 'pi'],
    numpy: ['array', 'arange', 'linspace', 'zeros', 'ones', 'mean', 'median', 'std', 'sum', 'sqrt', 'sin', 'cos', 'reshape', 'random', 'dot', 'max', 'min', 'pi'],
    pd: ['DataFrame', 'Series', 'read_csv', 'concat', 'merge', 'to_datetime', 'date_range'],
    pandas: ['DataFrame', 'Series', 'read_csv', 'concat', 'merge', 'to_datetime', 'date_range'],
    plt: ['plot', 'show', 'title', 'xlabel', 'ylabel', 'legend', 'grid', 'bar', 'hist', 'scatter', 'pie', 'figure', 'subplot', 'subplots', 'savefig', 'xlim', 'ylim']
  };
  var METHODS = {
    str: ['upper', 'lower', 'strip', 'split', 'join', 'replace', 'find', 'startswith', 'endswith', 'format', 'title', 'capitalize', 'count', 'isdigit', 'isalpha'],
    list: ['append', 'extend', 'insert', 'remove', 'pop', 'sort', 'reverse', 'index', 'count', 'copy', 'clear'],
    dict: ['keys', 'values', 'items', 'get', 'pop', 'update', 'setdefault', 'copy', 'clear']
  };

  /* ---------------- Darslar ---------------- */
  var LESSONS = [
    {
      id: 'l1', level: 'Boshlang‘ich', title: '1. Salom, Python!',
      intro: [
        'Python — o‘qish va yozish oson dasturlash tili. Dastur — kompyuterga beriladigan ketma-ket buyruqlar. Birinchi buyruq: print() — ekranga matn chiqaradi.',
        'Matn qo‘shtirnoq ichida yoziladi: "Salom". Izoh # belgisidan boshlanadi — Python uni o‘qimaydi, bu odamlar uchun eslatma.',
        'Har bir buyruq alohida qatorga yoziladi. Qatorning boshiga ortiqcha bo‘sh joy qo‘ymang — Python uchun bu muhim.'
      ],
      code: R`print("Salom, dunyo!")
print("Men Python o'rganyapman")
# Bu izoh — Python uni bajarmaydi
print(2 + 3)`,
      quiz: [
        { q: 'Ekranga matn chiqarish uchun qaysi funksiya ishlatiladi?', o: ['show()', 'print()', 'echo()', 'write()'], a: 1, why: 'Python da ekranga chiqarish funksiyasi print().' },
        { q: 'Python da izoh qaysi belgidan boshlanadi?', o: ['//', '--', '#', '/*'], a: 2, why: '# belgisidan keyingi qism izoh hisoblanadi.' },
        { q: 'print(2 + 3) nima chiqaradi?', o: ['2 + 3', '5', '23', 'Xato'], a: 1, why: 'Qo‘shtirnoqsiz ifoda hisoblanadi: 2 + 3 = 5.' }
      ],
      ex: [
        {
          id: 'e1_1', title: 'Salom, dunyo!', task: 'Ekranga aynan shu matnni chiqaring: Salom, dunyo!',
          starter: '# Bu yerga kod yozing\n', hint: 'print("Salom, dunyo!") — qo‘shtirnoq va undov belgisiga e’tibor bering.',
          test: R`ok(out.strip() == "Salom, dunyo!", "Chiqish aynan 'Salom, dunyo!' bo'lishi kerak")`
        },
        {
          id: 'e1_2', title: 'O‘zim haqimda', task: 'Uchta print() bilan o‘zingiz haqingizda uch qator yozing (ism, yosh, shahar).',
          starter: '# 3 ta print() yozing\n', hint: 'Har bir qator uchun alohida print() ishlating.',
          test: R`ok(len([l for l in out.strip().splitlines() if l.strip()]) >= 3, "Kamida 3 ta qator chiqishi kerak")`
        }
      ]
    },
    {
      id: 'l2', level: 'Boshlang‘ich', title: '2. O‘zgaruvchilar va ma’lumot turlari',
      intro: [
        'O‘zgaruvchi — qiymat saqlanadigan "quti". Nom = qiymat ko‘rinishida yaratiladi: yosh = 15.',
        'Asosiy turlar: int (butun son: 7), float (kasr: 6.1), str (matn: "Ali"), bool (True/False). Turni type() bilan bilib olasiz.',
        'O‘zgaruvchilar o‘ng tomondagi "O‘zgaruvchilar" panelida kod bajarilgach avtomatik ko‘rinadi.'
      ],
      code: R`ism = "Ali"
yosh = 15
bo_y = 1.62
talaba = True
print(type(ism), type(yosh), type(bo_y), type(talaba))
print(ism, "yoshi", yosh)`,
      quiz: [
        { q: 'x = 3.5 bo‘lsa, x ning turi nima?', o: ['int', 'str', 'float', 'bool'], a: 2, why: 'Kasr son float turiga kiradi.' },
        { q: 'Qaysi nom to‘g‘ri o‘zgaruvchi nomi?', o: ['2son', 'my-var', 'son_2', 'for'], a: 2, why: 'Nom raqamdan boshlanmaydi, tire bo‘lmaydi va kalit so‘z bo‘lmaydi.' },
        { q: '"5" + "3" natijasi nima?', o: ['8', '"53"', 'Xato', '15'], a: 1, why: 'Matnlar qo‘shilganda ulanadi: "53".' }
      ],
      ex: [
        {
          id: 'e2_1', title: 'Hisob-kitob', task: 'a = 7 va b = 3 berilgan. yigindi, ayirma va kopaytma nomli o‘zgaruvchilarni hisoblab yarating.',
          starter: 'a = 7\nb = 3\n# yigindi, ayirma, kopaytma o\'zgaruvchilarini yarating\n', hint: 'yigindi = a + b',
          test: R`ok(ns.get('yigindi') == 10, "yigindi = 10 bo'lishi kerak")
ok(ns.get('ayirma') == 4, "ayirma = 4 bo'lishi kerak")
ok(ns.get('kopaytma') == 21, "kopaytma = 21 bo'lishi kerak")`
        },
        {
          id: 'e2_2', title: 'Turlar', task: 'ism (matn) va yosh (butun son) o‘zgaruvchilarini yarating.',
          starter: '# ism va yosh o\'zgaruvchilari\n', hint: 'ism = "Ali"   yosh = 14',
          test: R`ok(isinstance(ns.get('ism'), str) and len(ns.get('ism')) > 0, "ism — bo'sh bo'lmagan matn (str) bo'lishi kerak")
ok(isinstance(ns.get('yosh'), int) and not isinstance(ns.get('yosh'), bool), "yosh — butun son (int) bo'lishi kerak")`
        }
      ]
    },
    {
      id: 'l3', level: 'Boshlang‘ich', title: '3. Ma’lumot kiritish va amallar',
      intro: [
        'input() foydalanuvchidan matn oladi. U doim str qaytaradi, shuning uchun son kerak bo‘lsa int() yoki float() bilan o‘giring: son = int(input("Son: ")).',
        'Amallar: + - * / (bo‘lish, natija float), // (butun bo‘lish), % (qoldiq), ** (daraja).',
        'f-satr matn ichiga qiymat qo‘yishni osonlashtiradi: f"Salom, {ism}!".'
      ],
      code: R`ism = input("Ismingiz: ")
print(f"Salom, {ism}!")
son = int(input("Son kiriting: "))
print("Kvadrati:", son ** 2)`,
      quiz: [
        { q: 'input() qanday turdagi qiymat qaytaradi?', o: ['int', 'float', 'str', 'bool'], a: 2, why: 'input() doim matn (str) qaytaradi.' },
        { q: '17 % 5 nechaga teng?', o: ['3', '2', '3.4', '12'], a: 1, why: '% qoldiqni beradi: 17 = 3*5 + 2.' },
        { q: '7 // 2 nechaga teng?', o: ['3.5', '4', '3', '1'], a: 2, why: '// butun bo‘lishni bajaradi.' }
      ],
      ex: [
        {
          id: 'e3_1', title: 'Salomlashish', task: 'Ismni so‘rang va "Salom, <ism>!" deb chiqaring. Masalan Ali kiritilsa: Salom, Ali!',
          starter: 'ism = input("Ismingiz: ")\n', hint: 'print("Salom, " + ism + "!")',
          cases: [{ inputs: ['Ali'], expect: 'Salom, Ali!' }, { inputs: ['Gulnora'], expect: 'Salom, Gulnora!' }]
        },
        {
          id: 'e3_2', title: 'Ikki son yig‘indisi', task: 'Ikkita son kiriting va ularning yig‘indisini chiqaring.',
          starter: 'a = int(input())\nb = int(input())\n', hint: 'print(a + b)',
          cases: [{ inputs: ['12', '30'], expect: '42' }, { inputs: ['5', '-8'], expect: '-3' }]
        }
      ]
    },
    {
      id: 'l4', level: 'Boshlang‘ich', title: '4. Shart operatorlari (if / elif / else)',
      intro: [
        'if shartga qarab kod bajaradi. Shartdan keyin ikki nuqta (:) qo‘yiladi, ichki qatorlar esa 4 ta bo‘sh joy bilan suriladi.',
        'Taqqoslash: == (teng), != (teng emas), <, >, <=, >=. Shartlarni and, or, not bilan birlashtirasiz.',
        'elif — qo‘shimcha shart, else — hech biri to‘g‘ri kelmasa.'
      ],
      code: R`ball = 86
if ball >= 90:
    print("A'lo")
elif ball >= 70:
    print("Yaxshi")
else:
    print("Qoniqarli")`,
      quiz: [
        { q: 'Shart operatoridan keyin qaysi belgi qo‘yiladi?', o: [';', ':', '.', ','], a: 1, why: 'if shart: — ikki nuqta bilan tugaydi.' },
        { q: 'Qaysi operator "teng emas"ni bildiradi?', o: ['=!', '<>', '!=', '=/='], a: 2, why: 'Python da teng emas — !=.' },
        { q: 'x = 5. "x > 3 and x < 10" natijasi?', o: ['True', 'False', 'Xato', '5'], a: 0, why: 'Ikkala shart ham to‘g‘ri.' }
      ],
      ex: [
        {
          id: 'e4_1', title: 'Juft yoki toq', task: 'Son kiriting. Juft bo‘lsa "Juft", toq bo‘lsa "Toq" deb chiqaring.',
          starter: 'n = int(input())\n', hint: 'n % 2 == 0 sharti juftlikni tekshiradi.',
          cases: [{ inputs: ['8'], expect: 'Juft', label: '8 uchun "Juft" chiqishi kerak' }, { inputs: ['7'], expect: 'Toq', label: '7 uchun "Toq" chiqishi kerak' }]
        },
        {
          id: 'e4_2', title: 'Baho', task: 'Ball kiriting: 90 va undan yuqori — "A\'lo", 70–89 — "Yaxshi", qolgani — "Qoniqarli".',
          starter: 'ball = int(input())\n', hint: 'Avval ball >= 90 ni tekshiring, keyin elif ball >= 70.',
          cases: [{ inputs: ['95'], expect: "A'lo" }, { inputs: ['75'], expect: 'Yaxshi' }, { inputs: ['40'], expect: 'Qoniqarli' }]
        }
      ]
    },
    {
      id: 'l5', level: 'Boshlang‘ich', title: '5. Sikllar (for va while)',
      intro: [
        'for sikli ketma-ketlik bo‘ylab yuradi. range(5) — 0,1,2,3,4; range(1, 6) — 1..5; range(0, 10, 2) — 0,2,4,6,8.',
        'while sikli shart to‘g‘ri bo‘lguncha takrorlaydi. Shartni o‘zgartirishni unutmang, aks holda sikl cheksiz bo‘ladi (Stop tugmasi bilan to‘xtatiladi).',
        'break — siklni to‘xtatadi, continue — keyingi qadamga o‘tadi.'
      ],
      code: R`for i in range(1, 6):
    print("Qadam", i)

n = 3
while n > 0:
    print(n)
    n -= 1
print("Tayyor!")`,
      quiz: [
        { q: 'range(1, 4) qanday sonlarni beradi?', o: ['1,2,3,4', '1,2,3', '0,1,2,3', '2,3,4'], a: 1, why: 'Oxirgi son kirmaydi: 1, 2, 3.' },
        { q: 'Siklni darhol to‘xtatish uchun nima ishlatiladi?', o: ['stop', 'exit', 'break', 'end'], a: 2, why: 'break siklni tugatadi.' },
        { q: 'while True: bo‘lsa nima bo‘ladi?', o: ['Bir marta ishlaydi', 'Xato beradi', 'Cheksiz takrorlanadi (break bo‘lmasa)', 'Ishlamaydi'], a: 2, why: 'Shart doim to‘g‘ri, shuning uchun break kerak.' }
      ],
      ex: [
        {
          id: 'e5_1', title: '1 dan 10 gacha', task: '1 dan 10 gacha sonlarni har birini alohida qatorga chiqaring.',
          starter: '# for sikli yozing\n', hint: 'for i in range(1, 11): print(i)',
          test: R`ok(out.split() == [str(i) for i in range(1, 11)], "1 dan 10 gacha sonlar, har biri alohida qatorda chiqishi kerak")`
        },
        {
          id: 'e5_2', title: '1 dan 100 gacha yig‘indi', task: '1 dan 100 gacha sonlar yig‘indisini hisoblab chiqaring.',
          starter: 'yigindi = 0\n', hint: 'Siklda yigindi += i qiling, so‘ng print(yigindi).',
          test: R`ok("5050" in out, "Natija 5050 chiqishi kerak")`
        },
        {
          id: 'e5_3', title: 'Faktorial', task: 'n sonini kiriting va n! (faktorial) ni chiqaring. 5 uchun 120.',
          starter: 'n = int(input())\n', hint: 'natija = 1 dan boshlab 2..n gacha ko‘paytiring.',
          cases: [{ inputs: ['5'], expect: '120' }, { inputs: ['0'], expect: '1' }, { inputs: ['7'], expect: '5040' }]
        }
      ]
    },
    {
      id: 'l6', level: 'O‘rta', title: '6. Funksiyalar',
      intro: [
        'Funksiya — nom berilgan, qayta ishlatiladigan kod bo‘lagi. def nom(argumentlar): bilan yaratiladi, return natijani qaytaradi.',
        'Funksiyaga standart qiymat berish mumkin: def salom(ism="do‘st"). Funksiya ichida yaratilgan o‘zgaruvchi faqat ichkarida ko‘rinadi (lokal).',
        'Yaxshi funksiya bitta ish bajaradi va nomi nima qilishini aytib turadi.'
      ],
      code: R`def kvadrat(x):
    return x * x

def salom(ism="do'st"):
    return "Salom, " + ism + "!"

print(kvadrat(6))
print(salom())
print(salom("Ali"))`,
      quiz: [
        { q: 'Funksiya qaysi kalit so‘z bilan yaratiladi?', o: ['function', 'def', 'fun', 'make'], a: 1, why: 'Python da def ishlatiladi.' },
        { q: 'return nima qiladi?', o: ['Ekranga chiqaradi', 'Natijani qaytarib funksiyani tugatadi', 'Siklni to‘xtatadi', 'Xato beradi'], a: 1, why: 'return qiymatni chaqiruvchiga qaytaradi.' },
        { q: 'Return yozilmagan funksiya nima qaytaradi?', o: ['0', '""', 'None', 'False'], a: 2, why: 'Hech narsa qaytarilmasa — None.' }
      ],
      ex: [
        {
          id: 'e6_1', title: 'Kvadrat', task: 'kvadrat(x) funksiyasini yozing: x ning kvadratini qaytarsin.',
          starter: 'def kvadrat(x):\n    pass\n', hint: 'return x * x',
          test: R`f = ns.get('kvadrat')
ok(callable(f), "kvadrat funksiyasi aniqlanmagan")
ok(callable(f) and f(5) == 25, "kvadrat(5) = 25 bo'lishi kerak")
ok(callable(f) and f(-3) == 9, "kvadrat(-3) = 9 bo'lishi kerak")`
        },
        {
          id: 'e6_2', title: 'Eng katta', task: 'eng_katta(a, b, c) funksiyasi uchta sonning eng kattasini qaytarsin (max() ishlatmasdan).',
          starter: 'def eng_katta(a, b, c):\n    pass\n', hint: 'Taqqoslashlar bilan: if a >= b and a >= c: ...',
          test: R`f = ns.get('eng_katta')
ok(callable(f), "eng_katta funksiyasi aniqlanmagan")
ok(callable(f) and f(1, 5, 3) == 5, "eng_katta(1, 5, 3) = 5")
ok(callable(f) and f(9, 2, 4) == 9, "eng_katta(9, 2, 4) = 9")
ok(callable(f) and f(-1, -5, -3) == -1, "eng_katta(-1, -5, -3) = -1")`
        },
        {
          id: 'e6_3', title: 'Tub son', task: 'tub_son(n) funksiyasi n tub bo‘lsa True, aks holda False qaytarsin.',
          starter: 'def tub_son(n):\n    pass\n', hint: '2 dan √n gacha bo‘luvchi bormi tekshiring. 1 va undan kichik sonlar tub emas.',
          test: R`f = ns.get('tub_son')
ok(callable(f), "tub_son funksiyasi aniqlanmagan")
ok(callable(f) and f(2) is True, "tub_son(2) = True")
ok(callable(f) and f(17) is True, "tub_son(17) = True")
ok(callable(f) and f(15) is False, "tub_son(15) = False")
ok(callable(f) and f(1) is False, "tub_son(1) = False")`
        }
      ]
    },
    {
      id: 'l7', level: 'O‘rta', title: '7. List va Dictionary',
      intro: [
        'List — tartiblangan, o‘zgartiriladigan ro‘yxat: [3, 1, 2]. Elementga indeks bilan murojaat qilinadi (0 dan boshlanadi): a[0]. Asosiy metodlar: append, remove, sort, len().',
        'Dictionary — kalit: qiymat juftliklari: {"ism": "Ali", "yosh": 15}. Qiymat kalit bilan olinadi: d["ism"]. d.get("x", 0) — kalit yo‘q bo‘lsa xato bermaydi.',
        'Tuple (o‘zgarmas) va set (takrorlanmas) ham bor. "O‘zgaruvchilar" panelida ularning ichini ochib ko‘ra olasiz.'
      ],
      code: R`sonlar = [5, 2, 9, 1]
sonlar.append(7)
sonlar.sort()
print(sonlar, len(sonlar))

talaba = {"ism": "Ali", "yosh": 15}
talaba["kurs"] = "Python"
for kalit, qiymat in talaba.items():
    print(kalit, "->", qiymat)`,
      quiz: [
        { q: 'a = [4, 5, 6]. a[1] nechaga teng?', o: ['4', '5', '6', 'Xato'], a: 1, why: 'Indeks 0 dan boshlanadi, a[1] ikkinchi element.' },
        { q: 'Dictionary elementlari nima orqali olinadi?', o: ['Indeks', 'Kalit', 'Qator raqami', 'Tur'], a: 1, why: 'd[kalit] ko‘rinishida.' },
        { q: 'Ro‘yxat oxiriga element qo‘shadigan metod?', o: ['add', 'push', 'append', 'insert_end'], a: 2, why: 'append() oxiriga qo‘shadi.' }
      ],
      ex: [
        {
          id: 'e7_1', title: 'Eng katta va yig‘indi', task: 'sonlar = [4, 8, 15, 16, 23, 42] berilgan. eng_katta va yigindi o‘zgaruvchilarini hisoblang.',
          starter: 'sonlar = [4, 8, 15, 16, 23, 42]\n', hint: 'max(sonlar) va sum(sonlar) funksiyalari bor.',
          test: R`ok(ns.get('eng_katta') == 42, "eng_katta = 42")
ok(ns.get('yigindi') == 108, "yigindi = 108")`
        },
        {
          id: 'e7_2', title: 'Talaba lug‘ati', task: 'talaba nomli dictionary yarating: kalitlari "ism", "yosh", "kurs".',
          starter: '# talaba = {...}\n', hint: 'talaba = {"ism": "Ali", "yosh": 15, "kurs": "Python"}',
          test: R`t = ns.get('talaba')
ok(isinstance(t, dict), "talaba — dictionary bo'lishi kerak")
ok(isinstance(t, dict) and all(k in t for k in ('ism', 'yosh', 'kurs')), "ism, yosh, kurs kalitlari bo'lishi kerak")`
        },
        {
          id: 'e7_3', title: 'So‘z sanash', task: 'soz_sanash(matn) funksiyasi har bir so‘z necha marta uchrashini dictionary qilib qaytarsin.',
          starter: 'def soz_sanash(matn):\n    pass\n', hint: 'matn.split() bilan so‘zlarga ajrating, dict.get(so‘z, 0) + 1 bilan sanang.',
          test: R`f = ns.get('soz_sanash')
ok(callable(f), "soz_sanash funksiyasi aniqlanmagan")
ok(callable(f) and f("a b a c a b") == {"a": 3, "b": 2, "c": 1}, "soz_sanash('a b a c a b') = {'a': 3, 'b': 2, 'c': 1}")
ok(callable(f) and f("") == {}, "bo'sh matn uchun bo'sh lug'at")`
        }
      ]
    },
    {
      id: 'l8', level: 'O‘rta', title: '8. Matnlar bilan ishlash',
      intro: [
        'Matn (str) ham ketma-ketlik: s[0] — birinchi harf, s[-1] — oxirgisi, s[1:4] — kesim. Matn o‘zgarmas: metodlar yangi matn qaytaradi.',
        'Foydali metodlar: upper(), lower(), strip(), split(), join(), replace(), find(), startswith(). len(s) — uzunlik.',
        'Teskari matn: s[::-1].'
      ],
      code: R`s = "  Python AI School  "
print(s.strip().upper())
print(s.split())
print("-".join(["a", "b", "c"]))
print("Python"[::-1])`,
      quiz: [
        { q: '"salom"[1:3] nima beradi?', o: ['sa', 'al', 'alo', 'lo'], a: 1, why: 'Kesim 1-indeksdan 3-indeksgacha (3 kirmaydi): "al".' },
        { q: '"abc".upper() natijasi?', o: ['abc', 'ABC', 'Abc', 'Xato'], a: 1, why: 'upper() katta harflarga o‘giradi.' },
        { q: 'Matnni so‘zlarga ajratadigan metod?', o: ['cut()', 'split()', 'break()', 'parts()'], a: 1, why: 'split() bo‘shliq bo‘yicha ajratadi.' }
      ],
      ex: [
        {
          id: 'e8_1', title: 'Teskari matn', task: 'teskari(s) funksiyasi matnni teskari qilib qaytarsin.',
          starter: 'def teskari(s):\n    pass\n', hint: 'return s[::-1]',
          test: R`f = ns.get('teskari')
ok(callable(f), "teskari funksiyasi aniqlanmagan")
ok(callable(f) and f("Python") == "nohtyP", "teskari('Python') = 'nohtyP'")
ok(callable(f) and f("") == "", "bo'sh matn uchun bo'sh matn")`
        },
        {
          id: 'e8_2', title: 'Palindrom', task: 'palindrom(s) funksiyasi matn (katta-kichik harf va bo‘shliqlarga e’tiborsiz) palindrom bo‘lsa True qaytarsin.',
          starter: 'def palindrom(s):\n    pass\n', hint: 'Avval s.lower().replace(" ", "") qiling, so‘ng teskarisi bilan solishtiring.',
          test: R`f = ns.get('palindrom')
ok(callable(f), "palindrom funksiyasi aniqlanmagan")
ok(callable(f) and f("Madam") is True, "palindrom('Madam') = True")
ok(callable(f) and f("Ali tilA") is True, "palindrom('Ali tilA') = True")
ok(callable(f) and f("Python") is False, "palindrom('Python') = False")`
        }
      ]
    },
    {
      id: 'l9', level: 'O‘rta', title: '9. Xatolar va fayllar',
      intro: [
        'Xato (exception) dasturni to‘xtatadi. try/except uni ushlab, dastur ishini davom ettiradi: try: ... except ValueError: ...',
        'Eng ko‘p uchraydigan xatolar: ValueError (noto‘g‘ri qiymat), ZeroDivisionError (nolga bo‘lish), KeyError, IndexError, NameError, TypeError.',
        'Fayl bilan ishlash: with open("fayl.txt", "w", encoding="utf-8") as f: f.write("matn"). IDE da yaratilgan fayllar chapdagi "Fayllar" panelida ko‘rinadi.'
      ],
      code: R`try:
    son = int("abc")
except ValueError:
    print("Bu son emas!")

with open("salom.txt", "w", encoding="utf-8") as f:
    f.write("Salom, fayl!")
with open("salom.txt", encoding="utf-8") as f:
    print(f.read())`,
      quiz: [
        { q: 'int("abc") qaysi xatoni beradi?', o: ['TypeError', 'ValueError', 'NameError', 'KeyError'], a: 1, why: 'Qiymat noto‘g‘ri: ValueError.' },
        { q: 'Xatoni ushlash uchun qaysi blok ishlatiladi?', o: ['catch', 'try/except', 'if/else', 'error'], a: 1, why: 'Python da try/except.' },
        { q: 'Faylga yozish rejimi qaysi?', o: ['"r"', '"w"', '"x"', '"e"'], a: 1, why: '"w" — yozish (write).' }
      ],
      ex: [
        {
          id: 'e9_1', title: 'Xavfsiz bo‘lish', task: 'bol(a, b) funksiyasi a/b ni qaytarsin; b = 0 bo‘lsa None qaytarsin (try/except bilan).',
          starter: 'def bol(a, b):\n    pass\n', hint: 'try: return a / b   except ZeroDivisionError: return None',
          test: R`f = ns.get('bol')
ok(callable(f), "bol funksiyasi aniqlanmagan")
ok(callable(f) and f(10, 2) == 5, "bol(10, 2) = 5")
ok(callable(f) and f(1, 0) is None, "bol(1, 0) = None")`
        },
        {
          id: 'e9_2', title: 'Faylga yozish', task: 'hisobot.txt fayliga "AI School" matnini yozing va uni qaytadan o‘qib, matn o‘zgaruvchisiga saqlang.',
          starter: '# hisobot.txt faylini yozing va o\'qing\n', hint: 'with open("hisobot.txt", "w") ... keyin with open("hisobot.txt") as f: matn = f.read()',
          test: R`ok(ns.get('matn') == "AI School", "matn o'zgaruvchisi 'AI School' bo'lishi kerak")
import os
ok(os.path.exists('hisobot.txt'), "hisobot.txt fayli yaratilmagan")`
        }
      ]
    },
    {
      id: 'l10', level: 'O‘rta', title: '10. Modullar: math, random, datetime',
      intro: [
        'Modul — tayyor funksiyalar to‘plami. import math qilib, math.sqrt(16) kabi ishlatasiz. from math import pi — faqat kerakli qismni olish.',
        'math — matematika, random — tasodifiy sonlar, datetime — sana va vaqt, statistics — o‘rtacha va medianalar.',
        'Pandas, NumPy, Matplotlib kabi kutubxonalar ham import orqali ishlatiladi — IDE ularni birinchi marta ishlatilganda yuklaydi.'
      ],
      code: R`import math, random
from datetime import datetime

print(math.sqrt(144), math.pi)
print(random.randint(1, 6))
print(datetime.now().year)`,
      quiz: [
        { q: 'math.sqrt(81) nechaga teng?', o: ['9.0', '8', '81', '3'], a: 0, why: 'Kvadrat ildiz: 9.0.' },
        { q: 'Modulni ulash uchun qaysi kalit so‘z?', o: ['use', 'include', 'import', 'require'], a: 2, why: 'Python da import.' },
        { q: 'random.randint(1, 6) nima qaytaradi?', o: ['Faqat 1', '1 dan 6 gacha butun son (6 ham kiradi)', '0 dan 5 gacha', 'Kasr son'], a: 1, why: 'randint ikkala chegarani ham kiritadi.' }
      ],
      ex: [
        {
          id: 'e10_1', title: 'Doira yuzi', task: 'doira_yuzi(r) funksiyasi math.pi yordamida doira yuzini qaytarsin.',
          starter: 'import math\n\ndef doira_yuzi(r):\n    pass\n', hint: 'return math.pi * r ** 2',
          test: R`f = ns.get('doira_yuzi')
ok(callable(f), "doira_yuzi funksiyasi aniqlanmagan")
ok(callable(f) and abs(f(1) - 3.14159265) < 1e-6, "doira_yuzi(1) ≈ 3.14159")
ok(callable(f) and abs(f(2) - 12.5663706) < 1e-5, "doira_yuzi(2) ≈ 12.56637")`
        }
      ]
    },
    {
      id: 'l11', level: 'Yuqori', title: '11. Sinflar va obyektlar (OOP)',
      intro: [
        'Sinf — obyektlar uchun qolip. class Talaba: bilan yaratiladi, __init__ — obyekt yaratilganda ishlaydigan metod, self — obyektning o‘zi.',
        'Obyekt xususiyatlari (atributlar) self.nom orqali saqlanadi, metodlar esa obyekt nima qila olishini belgilaydi.',
        'Meros: class Ustoz(Odam): — Ustoz Odam sinfining hamma narsasini oladi va qo‘shimcha qo‘shadi.'
      ],
      code: R`class Talaba:
    def __init__(self, ism, yosh):
        self.ism = ism
        self.yosh = yosh

    def tanishtir(self):
        return f"Men {self.ism}, {self.yosh} yoshdaman"

t = Talaba("Ali", 15)
print(t.tanishtir())`,
      quiz: [
        { q: '__init__ metodi qachon ishlaydi?', o: ['Obyekt o‘chirilganda', 'Obyekt yaratilganda', 'Dastur tugaganda', 'Hech qachon'], a: 1, why: 'Konstruktor — obyekt yaratilganda ishga tushadi.' },
        { q: 'self nimani bildiradi?', o: ['Sinf nomini', 'Joriy obyektning o‘zini', 'Modulni', 'Funksiyani'], a: 1, why: 'self — metod chaqirilayotgan obyekt.' },
        { q: 'Meros olish sintaksisi qaysi?', o: ['class B(A):', 'class B extends A:', 'class B <- A:', 'B inherits A'], a: 0, why: 'Python da asosiy sinf qavs ichida yoziladi.' }
      ],
      ex: [
        {
          id: 'e11_1', title: 'Talaba sinfi', task: 'Talaba sinfini yarating: ism, yosh atributlari va tanishtir() metodi ("Men <ism>, <yosh> yoshdaman" qaytaradi).',
          starter: 'class Talaba:\n    pass\n', hint: '__init__(self, ism, yosh) ichida self.ism = ism ... ni yozing.',
          test: R`T = ns.get('Talaba')
ok(isinstance(T, type), "Talaba sinfi aniqlanmagan")
try:
    t = T("Ali", 15)
    ok(t.ism == "Ali" and t.yosh == 15, "ism va yosh atributlari saqlanishi kerak")
    ok(t.tanishtir() == "Men Ali, 15 yoshdaman", "tanishtir() = 'Men Ali, 15 yoshdaman'")
except Exception as e:
    ok(False, "Talaba('Ali', 15) yaratishda xato: %s" % e)`
        },
        {
          id: 'e11_2', title: 'Hisob raqam', task: 'Hisob sinfi: balans (boshlanishi 0), qosh(x) va ol(x) metodlari. Balansdan ko‘p yechib bo‘lmaydi (ValueError).',
          starter: 'class Hisob:\n    pass\n', hint: 'ol() ichida: if x > self.balans: raise ValueError("Mablag\' yetarli emas")',
          test: R`H = ns.get('Hisob')
ok(isinstance(H, type), "Hisob sinfi aniqlanmagan")
try:
    h = H()
    ok(h.balans == 0, "boshlang'ich balans 0")
    h.qosh(100); h.ol(30)
    ok(h.balans == 70, "100 qo'shib 30 olinsa, balans 70")
    try:
        h.ol(1000)
        ok(False, "balansdan ko'p yechilganda ValueError chiqishi kerak")
    except ValueError:
        ok(True, "ortiqcha yechishda ValueError")
except Exception as e:
    ok(False, "Hisob bilan ishlashda xato: %s" % e)`
        }
      ]
    },
    {
      id: 'l12', level: 'Yuqori', title: '12. Comprehension, lambda, generatorlar',
      intro: [
        'List comprehension ro‘yxatni bir qatorda yaratadi: [x * x for x in range(5) if x % 2 == 0]. Dictionary va set uchun ham bor.',
        'lambda — qisqa nomsiz funksiya: lambda x: x * 2. sorted(key=...), map, filter bilan juda qulay.',
        'Generator (yield) qiymatlarni kerak bo‘lganda hosil qiladi va xotirani tejaydi.'
      ],
      code: R`kvadratlar = [x * x for x in range(1, 6)]
print(kvadratlar)

sozlar = ["olma", "uzum", "anor"]
print(sorted(sozlar, key=lambda s: len(s)))

def sanagich(n):
    for i in range(n):
        yield i

print(list(sanagich(4)))`,
      quiz: [
        { q: '[x for x in range(3)] nima beradi?', o: ['[1,2,3]', '[0,1,2]', '[0,1,2,3]', 'Xato'], a: 1, why: 'range(3) = 0,1,2.' },
        { q: 'lambda nima?', o: ['Modul', 'Nomsiz qisqa funksiya', 'Sikl turi', 'Xato turi'], a: 1, why: 'lambda — qisqa anonim funksiya.' },
        { q: 'Generator qaysi kalit so‘z bilan yaratiladi?', o: ['return', 'yield', 'gen', 'next'], a: 1, why: 'yield qiymatni "beradi" va funksiyani to‘xtatib turadi.' }
      ],
      ex: [
        {
          id: 'e12_1', title: 'Juft kvadratlar', task: 'juft_kvadratlar(n) funksiyasi 1..n oralig‘idagi juft sonlarning kvadratlarini list comprehension bilan qaytarsin.',
          starter: 'def juft_kvadratlar(n):\n    pass\n', hint: 'return [x * x for x in range(1, n + 1) if x % 2 == 0]',
          test: R`f = ns.get('juft_kvadratlar')
ok(callable(f), "juft_kvadratlar funksiyasi aniqlanmagan")
ok(callable(f) and f(6) == [4, 16, 36], "juft_kvadratlar(6) = [4, 16, 36]")
ok(callable(f) and f(1) == [], "juft_kvadratlar(1) = []")`
        }
      ]
    },
    {
      id: 'l13', level: 'Yuqori', title: '13. NumPy, Pandas va Matplotlib',
      intro: [
        'NumPy — tez massivlar va matematika. Pandas — jadval (DataFrame) bilan ishlash. Matplotlib — grafiklar.',
        'IDE bu kutubxonalarni import qilganingizda avtomatik yuklaydi (birinchi marta bir necha soniya ketadi).',
        'plt.show() grafikni o‘ng paneldagi "Grafiklar" bo‘limida ko‘rsatadi.'
      ],
      code: R`import numpy as np
import pandas as pd
import matplotlib.pyplot as plt

a = np.array([3, 1, 4, 1, 5])
print(a.mean(), a.max())

df = pd.DataFrame({"x": [1, 2, 3], "y": [2, 4, 6]})
print(df)

plt.plot(df["x"], df["y"])
plt.title("y = 2x")
plt.show()`,
      quiz: [
        { q: 'Pandas dagi jadval turi qanday ataladi?', o: ['Table', 'DataFrame', 'Sheet', 'Matrix'], a: 1, why: 'pandas.DataFrame.' },
        { q: 'Grafikni ko‘rsatish uchun qaysi funksiya?', o: ['plt.draw()', 'plt.show()', 'plt.print()', 'plt.display()'], a: 1, why: 'plt.show().' },
        { q: 'np.array([1, 2, 3]).mean() natijasi?', o: ['6', '2.0', '1', '3'], a: 1, why: 'O‘rtacha qiymat: (1+2+3)/3 = 2.0.' }
      ],
      ex: [
        {
          id: 'e13_1', title: 'NumPy o‘rtacha', task: 'NumPy yordamida sonlar = [4, 8, 15, 16, 23, 42] ning o‘rtachasini ortacha o‘zgaruvchisiga yozing.',
          starter: 'import numpy as np\nsonlar = [4, 8, 15, 16, 23, 42]\n', hint: 'ortacha = np.mean(sonlar)',
          test: R`ok(abs(float(ns.get('ortacha', -1)) - 18.0) < 1e-9, "ortacha = 18.0 bo'lishi kerak")`
        },
        {
          id: 'e13_2', title: 'Pandas filtr', task: 'df jadvalidan balli 80 dan yuqori talabalarni yuqori nomli jadvalga ajrating.',
          starter: 'import pandas as pd\ndf = pd.DataFrame({"ism": ["Ali", "Vali", "Gulnora", "Sardor"], "ball": [85, 92, 78, 95]})\n', hint: 'yuqori = df[df["ball"] > 80]',
          test: R`y = ns.get('yuqori')
ok(y is not None and len(y) == 3, "yuqori jadvalda 3 ta qator bo'lishi kerak")
ok(y is not None and set(y['ism']) == {"Ali", "Vali", "Sardor"}, "Ali, Vali va Sardor ajratilishi kerak")`
        }
      ]
    },
    {
      id: 'l14', level: 'Yuqori', title: '14. Algoritmlar',
      intro: [
        'Algoritm — masalani yechishning aniq qadamlari. Yaxshi algoritm to‘g‘ri va tez ishlaydi.',
        'Fibonachchi: har bir son oldingi ikkitasining yig‘indisi (0, 1, 1, 2, 3, 5...). Ikkilik qidiruv: tartiblangan ro‘yxatda o‘rtasidan boshlab yarmiga qisqartirib qidiradi. Saralash: sonlarni tartibga solish.',
        'Kodning tezligini IDE pastida ko‘rsatiladigan bajarilish vaqti orqali taqqoslab ko‘ring.'
      ],
      code: R`def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a

def ikkilik_qidiruv(r, x):
    l, h = 0, len(r) - 1
    while l <= h:
        m = (l + h) // 2
        if r[m] == x: return m
        if r[m] < x: l = m + 1
        else: h = m - 1
    return -1

print([fib(i) for i in range(10)])
print(ikkilik_qidiruv([1, 3, 5, 7, 9], 7))`,
      quiz: [
        { q: 'Ikkilik qidiruv qaysi ro‘yxatda ishlaydi?', o: ['Istalgan', 'Tartiblangan', 'Faqat matnli', 'Faqat bo‘sh'], a: 1, why: 'Ro‘yxat tartiblangan bo‘lishi shart.' },
        { q: 'fib(7) nechaga teng (fib(0)=0, fib(1)=1)?', o: ['8', '13', '21', '5'], a: 1, why: '0,1,1,2,3,5,8,13 — 7-indeksda 13.' },
        { q: 'Tez ishlaydigan algoritm uchun nima muhim?', o: ['Qatorlar ko‘pligi', 'Amallar sonini kamaytirish', 'Uzun nomlar', 'Ko‘p izoh'], a: 1, why: 'Kerakli amallar soni qanchalik kam bo‘lsa, shuncha tez.' }
      ],
      ex: [
        {
          id: 'e14_1', title: 'Fibonachchi', task: 'fib(n) funksiyasi n-Fibonachchi sonini qaytarsin (fib(0)=0, fib(1)=1).',
          starter: 'def fib(n):\n    pass\n', hint: 'a, b = 0, 1 dan boshlab n marta a, b = b, a + b qiling.',
          test: R`f = ns.get('fib')
ok(callable(f), "fib funksiyasi aniqlanmagan")
ok(callable(f) and [f(i) for i in range(10)] == [0, 1, 1, 2, 3, 5, 8, 13, 21, 34], "fib(0..9) = 0,1,1,2,3,5,8,13,21,34")
ok(callable(f) and f(50) == 12586269025, "fib(50) = 12586269025 (tez ishlashi kerak)")`
        },
        {
          id: 'e14_2', title: 'Ikkilik qidiruv', task: 'ikkilik_qidiruv(r, x): tartiblangan r ro‘yxatda x ning indeksini yoki topilmasa -1 qaytarsin.',
          starter: 'def ikkilik_qidiruv(r, x):\n    pass\n', hint: 'l=0, h=len(r)-1; o‘rtadagi elementni x bilan solishtirib, chegarani suring.',
          test: R`f = ns.get('ikkilik_qidiruv')
ok(callable(f), "ikkilik_qidiruv funksiyasi aniqlanmagan")
ok(callable(f) and f([1, 3, 5, 7, 9], 7) == 3, "[1,3,5,7,9] da 7 ning indeksi 3")
ok(callable(f) and f([1, 3, 5, 7, 9], 4) == -1, "topilmasa -1")
ok(callable(f) and f(list(range(0, 2000, 2)), 1998) == 999, "katta ro'yxatda ham to'g'ri ishlashi kerak")`
        },
        {
          id: 'e14_3', title: 'Pufakchali saralash', task: 'saralash(r) funksiyasi ro‘yxatni o‘sish tartibida saralab YANGI ro‘yxat qaytarsin (sorted() ishlatmasdan).',
          starter: 'def saralash(r):\n    pass\n', hint: 'Ro‘yxat nusxasini oling va qo‘shni elementlarni almashtirib chiqing.',
          test: R`f = ns.get('saralash')
ok(callable(f), "saralash funksiyasi aniqlanmagan")
ok(callable(f) and f([5, 2, 9, 1, 5, 6]) == [1, 2, 5, 5, 6, 9], "saralash([5,2,9,1,5,6]) = [1,2,5,5,6,9]")
a = [3, 1, 2]
r = f(a) if callable(f) else None
ok(r is not None and a == [3, 1, 2], "asl ro'yxat o'zgarmasligi kerak")
ok(callable(f) and f([]) == [], "bo'sh ro'yxat uchun []")`
        }
      ]
    }
  ];

  window.IDE_DATA = {
    STARTER_FILES: STARTER_FILES, KEYWORDS: KEYWORDS, BUILTINS: BUILTINS, SNIPPETS: SNIPPETS, MODULES: MODULES, METHODS: METHODS, LESSONS: LESSONS
  };
})();
