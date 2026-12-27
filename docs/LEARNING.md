<div dir="rtl">

# إحنا بنينا إيه، وإزاي تشرحه

كل جزء هنا فيه: الفكرة بمثال من الحياة، وبعدها الكود، وبعدها تقولها إزاي في الإنترفيو.

## ١. الفيديو عبارة عن صور

**تخيل كده** الكشكول اللي كنا بنرسم على طرف كل صفحة فيه رسمة مختلفة شوية، ولما نقلّب بسرعة الرسمة تتحرك. الفيديو نفس الفكرة: ٣٠ صورة في الثانية. كل صورة اسمها **frame**.

مكتبة **Remotion** بتخليك ترسم كل صفحة في الكشكول بـ React. بتديك رقم الـ frame، وإنت بترجّع شكل الشاشة عند الرقم ده:

<div dir="ltr">

```tsx
const frame = useCurrentFrame();   // رقم الصفحة في الكشكول
const enter = useEnter();          // بيمشي من 0 لـ 1 بنعومة
<div style={{ opacity: enter }} /> // شفاف في الأول وبعدين يظهر
```

</div>

القاعدة المهمة: نفس رقم الـ frame لازم يدّي نفس الصورة كل مرة. عشان كده ممنوع `Math.random()` و`Date.now()` جوه المشهد. الخاصية دي اسمها **deterministic**، يعني نتيجته ثابتة ومتوقعة.

**في الإنترفيو:** "The video is a pure function of the frame number. The same component runs in the live preview and in the headless renderer, so what you see is what you export."

الكود: `src/video/explainer-video.tsx`

## ٢. الـ Plugins: مشهد جديد من غير ما تلمس القديم

**تخيل كده** مشترك الكهربا. المشترك مش عارف إنت هتركّب شاحن ولا مروحة، هو عارف شكل الفيشة بس. أي جهاز فيشته مظبوطة هيشتغل.

- الفيشة هنا اسمها **interface**: اتفاق على الشكل. عندنا هو `SceneDefinition`: ليه id واسم وخانات وComponent.
- المشترك اسمه **registry**: قايمة بكل المشاهد الموجودة.

<div dir="ltr">

```ts
const modules = require.context("../scenes", false, /\.tsx$/);
```

</div>

السطر ده بيقول للـ bundler (البرنامج اللي بيجمّع ملفات المشروع): هات كل ملفات الفولدر ده. يعني تحط ملف في `src/scenes` يظهر في البرنامج لوحده.

**في الإنترفيو:** "Scenes follow the open/closed principle. Adding one means adding a file, not editing the editor. The form and the component's prop types are both derived from the same field definitions."

الكود: `src/scene-kit/registry.ts` و`src/scene-kit/fields.ts`

## ٣. الـ 3D: مدينة واحدة وكاميرا بتتحرك

**تخيل كده** ماكيت مدينة على ترابيزة وإنت ماسك الموبايل وبتصوّره. المدينة ثابتة، وإيدك هي اللي بتتحرك. كل مشهد عندنا هو حركة جديدة للكاميرا في نفس الماكيت.

- **Three.js**: مكتبة بترسم 3D في المتصفح.
- **Orthographic camera**: كاميرا من غير منظور، يعني البعيد مش بيصغر. ده اللي بيدي شكل الـ **isometric** بتاع الألعاب.
- **Route**: العربية بتمشي على نقط، و`pointOnRoute` بتقول: بعد ٤٠٪ من الطريق العربية فين وباصّة فين؟

كل مشهد بيبدأ وينتهي بنفس الزوم والزاوية، فلو المشهد بدأ من مكان ما اللي قبله خلص، القطع مش بيبان.

**في الإنترفيو:** "All shots share one world. The camera position is computed from the frame, and labels are HTML projected from 3D to screen coordinates so text stays sharp."

الكود: `src/video/city/` و`src/scenes/city.tsx`

## ٤. الصوت هو اللي بيحدد طول المشهد

**تخيل كده** إنك بتشرح لصاحبك ومعاك صور. مش هتقلب الصورة غير لما تخلص كلامك عليها. الكلام هو اللي ماشي بالإيقاع.

1. `MediaRecorder` بيسجل من المايك.
2. المتصفح بيسجل بصيغة WebM، ودي مش بتكتب مدة التسجيل جواها. فبنحوّله لـ **WAV**، صيغة بسيطة: ٤٤ byte معلومات، وبعدها الصوت خام.
3. السيرفر بيقرأ المدة من الملف نفسه، ومش بيصدّق رقم جاي من المتصفح.

**في الإنترفيو:** "I normalize every audio source to WAV because browser recordings have no reliable duration, and the timeline depends on it. The server derives the duration from the file instead of trusting the client."

الكود: `src/voice/` و`src/core/wav.ts`

### الصوت المقلّد: برنامجين بيتكلموا مع بعض

**تخيل كده** مطعم فيه شيف سوشي مش بيتكلم عربي. الجرسون بيبعتله ورقة، وهو يرجّعله الطبق. مش محتاجين يفهموا لغة بعض، محتاجين شكل ورقة متفقين عليه.

- البرنامج مكتوب بـ TypeScript، وموديل الصوت بـ Python. Node بيشغّل Python كـ **child process**، وبيبعتله سطر JSON لكل نص.
- الموديل تقيل، فبنسيبه شغال بين الطلبات بدل ما نحمّله كل مرة. ولو قعد ١٠ دقايق فاضي بنقفله عشان الذاكرة.

**في الإنترفيو:** "The model runs in a long-lived Python child process that speaks JSON lines over stdin and stdout, so the model loads once and a crash in Python can't take down the web server."

الكود: `src/server/voice-engine.ts` و`voice-engine/engine.py`

## ٥. الحفظ من غير ما تضيّع حاجة

**تخيل كده** إنك بتبدّل لوحة على الحيطة. مش هتشيل القديمة وتقعد ترسم الجديدة على الحيطة. بترسمها على جنب، ولما تخلص تبدّلهم مرة واحدة.

- بنكتب في ملف مؤقت وبعدين نغيّر اسمه. ده اسمه **atomic write**: يا كله يا مفيش.
- **Debounce**: بنستنى ٦٠٠ ملي ثانية بعد آخر حرف تكتبه وبعدين نحفظ، بدل ما نحفظ مع كل حرف.
- كل الحفظ بيعدّي من interface واحد اسمه `Storage`. النهارده بيكتب على الهارد، وبكرة ممكن يكتب على سيرفر، وباقي الكود مش هيحس.

**في الإنترفيو:** "Persistence sits behind an interface, so moving from disk to a database is one new implementation. Autosave is debounced and serialized so an older save can't overwrite a newer one."

الكود: `src/server/storage.ts` و`src/components/editor/store.ts`

## ٦. الـ Render: طابور ومطبخ

**تخيل كده** مطعم فيه طباخ واحد. الطلبات بتقف في طابور، وإنت معاك رقم وبتبص على الشاشة تشوف طلبك وصل فين. مش واقف جوه المطبخ.

- الـ render بياخد دقايق، فمينفعش الـ request يفضل مستني. بنرد فورًا بـ **202 Accepted**، يعني "استلمت وهشتغل عليه".
- المتصفح بيسأل كل ثانية "وصلت لكام؟". ده اسمه **polling**.
- واحد بس في المرة، لأن الـ render بياكل المعالج كله.

**في الإنترفيو:** "Rendering is a background job. The API returns 202, the client polls for progress, and jobs run one at a time because each is CPU-bound."

الكود: `src/server/render-queue.ts`

## ٧. الأمان، حتى والبرنامج على جهازك

**تخيل كده** باب شقتك مفتوح عشان إنت بس اللي في الدور. لكن أي حد في العمارة يقدر يزق الباب. المواقع التانية المفتوحة في متصفحك تقدر تحاول تكلم `localhost`.

- بنبص على الـ **Origin**، يعني الطلب جاي من أنهي موقع، ونرفض أي حد غيرنا.
- أي id بيدخل في اسم ملف بنتأكد من حروفه، عشان محدش يبعت `../../` ويخرج بره الفولدر. الهجوم ده اسمه **path traversal**.

**في الإنترفيو:** "Local apps are still reachable from any website the user has open, so I validate Host and Origin, and I validate ids before they touch the file system."

الكود: `src/server/http.ts`

## جرّب بنفسك

1. اعمل مشهد `quote.tsx` من المثال اللي في الـ README، وشوفه ظهر لوحده.
2. غيّر لون العربية في `src/video/city/world.tsx`.
3. زوّد شجرة في `TREES`، أو مكان جديد في `src/video/city/map.ts`.

</div>

## Authentication و Authorization

**تخيل كده** فندق. الاستقبال بيراجع بطاقتك ويسألك "إنت مين؟"، وده اسمه **authentication**. وبعدها بتاخد كارت الأوضة، وكل باب بيسأل الكارت "مسموحلك تدخل؟"، وده اسمه **authorization**.

في البرنامج:

- **كلمة السر** هي البطاقة. مش بنخزنها هي، بنخزن بصمتها (hash). من البصمة صعب جدًا ترجع لكلمة السر.
- **الـ session** هي الكارت: رقم عشوائي في الـ cookie، بينتهي بعد ٣٠ يوم.
- **كل باب بيسأل بنفسه.** كل صفحة وكل طلب API بيراجع الكارت، مش الصفحة الأولى بس. ولو نسينا باب جديد، فيه اختبار بيفشل.
- **التصيير** بيتم في متصفح مخفي معهوش كارت، فبياخد مفتاح خاص بيفتح الصوت والصور بس.

## الشخصية بتتكلم إزاي من غير AI

**تخيل كده** واحد بيحرّك عروسة قفاز وهو سامع حد بيتكلم. مش محتاج يفهم الكلام: الصوت علي، يفتح إيده. الصوت سكت، يقفلها.

الكود بيعمل كده بالظبط في `src/core/speech.ts`. بيقسم التسجيل ٣٠ حتة في الثانية، ولكل حتة بيسأل سؤالين:

- **عالي قد إيه؟** ده بيفتح البق.
- **حاد قد إيه؟** الـ "س" حادة فالبق يعرض، والـ "و" تخينة فالبق يضيق.

وعشان بيسمع الصوت بس ومش بيفهم الكلام، شغال مع أي لغة.

## المشاعر بتيجي منين؟

**تخيل كده** ممثل ماسك ورقة، ومكتوب جنب كل جملة "استغرب" أو "ابتسم". البرنامج بيكتب الملاحظات دي لوحده، من غير AI:

1. **`src/core/feelings.ts` بيقرا الجملة.** آخرها علامة استفهام؟ يبقى فضول. فيها "thief"؟ يبقى قلق. شوية قواعد بسيطة، مش فهم حقيقي للكلام، وعشان كده تقدر تختار الإحساس بنفسك.
2. **`src/video/acting.ts` بيمثّل.** بيحوّل الإحساس لحركة حواجب وابتسامة وعينين. ولما صوتك يعلى على كلمة، بيرفع حواجبه أو يهز راسه.
3. **`src/video/puppet.ts` بيمط الرسمة.** زي رسمة على كاوتش: بيقسمها مربعات صغيرة ويحرّك كل مربع شوية.
