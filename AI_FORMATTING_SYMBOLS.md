# دليل استخدام رموز التنسيق في ملخص الذكاء الاصطناعي
# AI Summary Formatting Symbols Guide

## نظرة عامة / Overview

يمكنك استخدام رموز خاصة لتنسيق النص في ملخص الذكاء الاصطناعي. يدعم النظام التنسيق التلقائي للاتجاه (عربي/إنجليزي) بناءً على أول حرف في السطر.

You can use special symbols to format text in the AI summary. The system automatically detects text direction (Arabic/English) based on the first character of each line.

---

## 1. التنسيق النصي / Text Formatting

### **Bold Text (نص عريض)**

استخدم `**` قبل وبعد النص لعمل نص عريض.

Use `**` before and after text to make it bold.

**مثال / Example:**
```
هذا **نص عريض** في الجملة
This is **bold text** in the sentence
```

**النتيجة / Result:**
- هذا **نص عريض** في الجملة
- This is **bold text** in the sentence

---

### *Light Text (نص خفيف)*

استخدم `*` قبل وبعد النص لعمل نص خفيف (يستخدم خط خفيف).

Use `*` before and after text to make it light (uses light font).

**مثال / Example:**
```
هذا *نص خفيف* في الجملة
This is *light text* in the sentence
```

**النتيجة / Result:**
- هذا *نص خفيف* في الجملة
- This is *light text* in the sentence

---

## 2. تلوين النص / Text Color Highlighting

استخدم `[color:colorName]text[/color]` لتلوين النص.

Use `[color:colorName]text[/color]` to color the text.

### الألوان المدعومة / Supported Colors

| English | Arabic | Hex Code |
|---------|--------|----------|
| red | أحمر | #ef4444 |
| green | أخضر | #10b981 |
| blue | أزرق | #3b82f6 |
| yellow | أصفر | #f59e0b |
| orange | برتقالي | #f97316 |
| purple | بنفسجي | #a855f7 |
| pink | وردي | #ec4899 |
| gray | رمادي | #6b7280 |
| black | أسود | #000000 |
| white | أبيض | #ffffff |
| success | نجاح | #10b981 |
| error | خطأ | #ef4444 |
| warning | تحذير | #f59e0b |
| info | معلومات | #3b82f6 |

**مثال / Example:**
```
هذا [color:red]نص أحمر[/color] في الجملة
This is [color:green]green text[/color] here
```

**النتيجة / Result:**
- هذا <span style="color: #ef4444">نص أحمر</span> في الجملة
- This is <span style="color: #10b981">green text</span> here

---

## 3. تلوين الخلفية / Background Highlighting

استخدم `[bg:colorName]text[/bg]` لتلوين خلفية النص.

Use `[bg:colorName]text[/bg]` to highlight the text background.

**مثال / Example:**
```
هذا [bg:yellow]نص بخلفية صفراء[/bg] في الجملة
This is [bg:blue]highlighted text[/bg] here
```

**النتيجة / Result:**
- هذا <span style="background-color: #f59e0b; padding: 2px 4px; border-radius: 4px;">نص بخلفية صفراء</span> في الجملة
- This is <span style="background-color: #3b82f6; padding: 2px 4px; border-radius: 4px;">highlighted text</span> here

---

## 4. كتل الكود / Code Blocks

استخدم `[code:language:title]content[/code]` لعرض كتل الكود القابلة للنسخ.

Use `[code:language:title]content[/code]` to display copyable code blocks.

### التنسيق / Format

```
[code:language:title]
code content here
[/code]
```

**المعاملات / Parameters:**
- `language` (مطلوب): لغة البرمجة (javascript, python, html, css, etc.)
- `title` (اختياري): عنوان الكود
- `content`: محتوى الكود

**مثال / Example:**
```
[code:javascript:Example Function]
function greet(name) {
  return `Hello, ${name}!`;
}
console.log(greet("World"));
[/code]
```

**مثال آخر / Another Example:**
```
[code:python:Calculate Sum]
def calculate_sum(a, b):
    return a + b

result = calculate_sum(5, 3)
print(result)
[/code]
```

**مثال بدون عنوان / Example without title:**
```
[code:html:]
<div class="container">
  <h1>Hello World</h1>
</div>
[/code]
```

### المميزات / Features

- ✅ **نسخ الكود**: زر نسخ في رأس الكتلة
- ✅ **لغة البرمجة**: يعرض اسم اللغة كشارة
- ✅ **العنوان**: يعرض عنوان الكود (إذا كان موجوداً)
- ✅ **خط monospace**: يتم عرض الكود بخط monospace
- ✅ **تمرير أفقي**: يمكن التمرير أفقياً للكود الطويل
- ✅ **قابل للتحديد**: يمكن تحديد ونسخ النص يدوياً

---

## 5. الجمع بين التنسيقات / Combining Formats

يمكنك الجمع بين عدة تنسيقات في نفس النص.

You can combine multiple formats in the same text.

**مثال / Example:**
```
**Bold [color:red]red text[/color] bold**
*Light [bg:yellow]highlighted[/bg] light*
```

**النتيجة / Result:**
- **Bold <span style="color: #ef4444">red text</span> bold**
- *Light <span style="background-color: #f59e0b; padding: 2px 4px; border-radius: 4px;">highlighted</span> light*

---

## 6. اكتشاف الاتجاه التلقائي / Automatic Direction Detection

النظام يكتشف تلقائياً اتجاه النص بناءً على أول حرف في السطر:

The system automatically detects text direction based on the first character of each line:

- **عربي** (Arabic): إذا كان أول حرف عربي → محاذاة لليمين (RTL)
- **إنجليزي** (English): إذا كان أول حرف إنجليزي → محاذاة لليسار (LTR)

**مثال / Example:**
```
هذا سطر عربي يتم محاذاته لليمين تلقائياً
This English line is automatically aligned to the left
```

---

## 7. أمثلة شاملة / Complete Examples

### مثال 1: نص منسق / Formatted Text Example

```
**المقدمة**
هذا ملخص [color:green]مهم[/color] عن الموضوع.

**النقاط الرئيسية:**
1. نقطة [bg:yellow]مميزة[/bg]
2. نقطة [color:blue]ملونة[/color]
3. نقطة *خفيفة*
```

### مثال 2: كود برمجي / Code Example

```
**مثال على الدالة:**
[code:javascript:Hello World Function]
function sayHello(name) {
  const greeting = `Hello, ${name}!`;
  console.log(greeting);
  return greeting;
}

sayHello("World");
[/code]

**النتيجة:**
سيتم طباعة: [color:green]Hello, World![/color]
```

### مثال 3: نص مختلط / Mixed Content Example

```
**شرح الكود:**
هذا الكود يقوم بـ *إنشاء* دالة:

[code:python:Greet Function]
def greet(name):
    message = f"Welcome, {name}!"
    print(message)
    return message
[/code]

**ملاحظة:** [bg:yellow]هذا مثال بسيط[/bg] لتوضيح المفهوم.
```

---

## 8. قواعد مهمة / Important Rules

### ❌ تجنب / Avoid:

1. **عدم إغلاق العلامات**: تأكد من إغلاق جميع العلامات
   ```
   ❌ [color:red]text
   ✅ [color:red]text[/color]
   ```

2. **تداخل كتل الكود**: كتل الكود يجب أن تكون في سطر منفصل
   ```
   ❌ نص عادي [code:js:title]code[/code] نص آخر
   ✅ نص عادي
   ✅ [code:js:title]code[/code]
   ✅ نص آخر
   ```

3. **علامات غير متوازنة**: تأكد من أن علامات البداية والنهاية متطابقة
   ```
   ❌ [color:red]text[/bg]
   ✅ [color:red]text[/color]
   ```

### ✅ أفضل الممارسات / Best Practices:

1. استخدم تنسيقات واضحة ومنظمة
2. اجعل عناوين الكود وصفية
3. استخدم الألوان بشكل معتدل لسهولة القراءة
4. اترك مسافات كافية بين كتل الكود والنص العادي

---

## 9. دعم اللغات في كتل الكود / Code Block Language Support

يمكنك استخدام أي اسم لغة برمجة. الأمثلة الشائعة:

You can use any programming language name. Common examples:

- `javascript` أو `js`
- `python` أو `py`
- `html`
- `css`
- `java`
- `cpp` أو `c++`
- `csharp` أو `c#`
- `php`
- `ruby`
- `go`
- `rust`
- `sql`
- `json`
- `xml`
- `bash` أو `shell`
- وغيرها...

---

## 10. ملاحظات تقنية / Technical Notes

- **التنسيق**: يتم تطبيق التنسيق على مستوى الكلمة أو السطر
- **الألوان**: يمكن استخدام أسماء الألوان بالإنجليزية فقط
- **الخطوط**: 
  - النص العادي: FSAlbertArabicRegular
  - النص العريض: FSAlbertArabicBold
  - النص الخفيف: FSAlbertArabicLight
  - الكود: Monospace
- **الارتفاع بين الأسطر**: 32px للنص العادي
- **النسخ**: يتم نسخ الكود إلى الحافظة مع إشعار نجاح

---

## 11. دعم / Support

إذا واجهت مشاكل في استخدام التنسيقات، تأكد من:
- صحة إغلاق العلامات
- استخدام الأسماء الصحيحة للألوان
- فصل كتل الكود في أسطر منفصلة

For issues, make sure:
- All tags are properly closed
- Color names are correct
- Code blocks are on separate lines

---

**آخر تحديث / Last Updated:** 2024
