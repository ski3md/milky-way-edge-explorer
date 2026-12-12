"""Spanish (es) and Haitian Creole (ht) for the optional Reflection page (concepts/reflection.json).
AI translation, independently checked by a second AI; not reviewed by a native speaker.
Summaries written "in our words" are translated directly. Quotations are OUR translation of the named English
public-domain text, and the reference line says so; the page also shows the cited English text, marked as English.
Run from the repository root: python3 tools/reflect_es_ht.py"""
import json
PATH = 'concepts/reflection.json'
MV = {
 'wonder': (("Fe y asombro", "Muchas tradiciones empiezan donde también empieza la ciencia: mirando hacia arriba y preguntándose qué es todo esto y cuál es nuestro lugar."),
            ("Lafwa ak emèvèyman", "Anpil tradisyon kòmanse kote syans kòmanse tou: lè nou gade anwo e nou mande kisa tout sa a ye, e ki plas nou ladan l.")),
 'hope': (("Esperanza", "La esperanza tiene que ver con lo que viene: atravesar una noche difícil y construir juntos algo mejor."),
          ("Espwa", "Espwa gen pou wè ak sa k ap vini apre: travèse yon nwit ki di, e bati yon bagay ki pi bon ansanm.")),
 'love': (("Amor", "Muchas tradiciones coinciden en que lo que más importa es cómo nos tratamos unos a otros."),
          ("Lanmou", "Anpil tradisyon dakò ke sa ki pi enpòtan an se jan nou trete youn lòt.")),
}
# (tradition, text, ref, pause[, link text]) for es, then ht
P = {
 ('wonder', 0): (
  ("Judaísmo", "Cuando contemplo tus cielos, obra de tus dedos, / la luna y las estrellas que tú estableciste; / ¿qué es el hombre, para que te acuerdes de él?", "Del Salmo 8:4–5 (traducción nuestra del texto inglés de la versión JPS de 1917; 8:3–4 en muchas Biblias cristianas)", "La última vez que miraste un cielo nocturno despejado, ¿te hizo sentir pequeño, o parte de algo más grande?"),
  ("Jidayis", "Lè m gade syèl ou yo, travay dwèt ou, / lalin ak zetwal ou te mete nan plas yo; / kisa lòm ye pou ou sonje l?", "Soti nan Sòm 8:4–5 (tradiksyon pa nou apati tèks angle vèsyon JPS 1917 la; 8:3–4 nan anpil Bib kretyen)", "Dènye fwa ou te gade yon syèl lannwit ki klè, èske li te fè ou santi ou piti, oswa ou santi ou fè pati yon bagay ki pi gwo?")),
 ('wonder', 1): (
  ("Islam", "El Corán dice que en la creación de los cielos y la tierra, y en la sucesión de la noche y el día, hay señales de Dios para quienes usan su entendimiento.", "Corán 3:190 (con nuestras palabras)", "¿Qué notas cuando miras cómo el cielo pasa del día a la noche?"),
  ("Islam", "Koran an di ke nan kreyasyon syèl yo ak tè a, e nan lannwit k ap swiv lajounen, gen siy Bondye pou moun ki sèvi ak konprann yo.", "Koran 3:190 (ak pwòp mo pa nou)", "Kisa ou remake lè w ap gade syèl la chanje soti lajounen rive lannwit?")),
 ('wonder', 2): (
  ("Hinduismo", "¿Quién lo sabe de verdad y quién puede declarar aquí de dónde nació y de dónde viene esta creación?", "Del Rig Veda 10.129.6 (traducción nuestra del texto inglés de la traducción de Griffith, 1896)", "Este antiguo himno hace una pregunta y no pretende responderla. ¿Qué preguntas sobre el universo te gustaría más que tuvieran respuesta?"),
  ("Endouyis", "Kiyès ki konnen vre e kiyès ki ka deklare isit la, ki kote l te fèt e ki kote kreyasyon sa a soti?", "Soti nan Rig Veda 10.129.6 (tradiksyon pa nou apati tèks angle tradiksyon Griffith la, 1896)", "Ansyen im sa a poze yon kesyon e li pa pretann reponn li. Ki kesyon sou linivè ou ta pi renmen jwenn repons?")),
 ('wonder', 3): (
  ("Sijismo", "Gurú Nanak habla de mundos bajo mundos y de cientos de miles de cielos arriba, dice que quien intentara escribir la cuenta completa llegaría a su fin antes que la cuenta, y termina diciendo que solo Dios conoce su propia grandeza.", "Japji Sahib, pauri 22 (con nuestras palabras)", "¿Qué te parece demasiado grande para contarlo o describirlo?"),
  ("Sikis", "Guru Nanak pale de monn anba monn ak plizyè santèn milye syèl anwo, li di nenpòt moun ki ta eseye ekri tout kont lan ta rive nan bout li anvan kont lan fini, e li fini pou l di se sèlman Bondye ki konnen pwòp grandè li.", "Japji Sahib, pauri 22 (ak pwòp mo pa nou)", "Kisa ki twò gwo pou ou konte oswa dekri?")),
 ('hope', 0): (
  ("Judaísmo y cristianismo (Salmos)", "Por la noche puede durar el llanto, / pero la alegría llega por la mañana.", "Del Salmo 30:6 (traducción nuestra del texto inglés de la versión JPS de 1917; Salmo 30:5 en muchas Biblias cristianas)", "Cada noche en la Tierra termina porque el planeta sigue girando. ¿Qué te ayuda a esperar una mañana?"),
  ("Jidayis ak Krisyanis (Sòm)", "Kriye ka rete pandan nwit la, / men lajwa vini nan maten.", "Soti nan Sòm 30:6 (tradiksyon pa nou apati tèks angle vèsyon JPS 1917 la; Sòm 30:5 nan anpil Bib kretyen)", "Chak nwit sou Latè fini paske planèt la kontinye vire. Kisa ki ede ou tann yon maten?")),
 ('hope', 1): (
  ("Islam", "El Corán repite, dos veces seguidas, que la dificultad llega junto con la facilidad.", "Corán 94:5–6 (con nuestras palabras)", "¿Cuándo algo difícil terminó trayendo consigo algo bueno?"),
  ("Islam", "Koran an repete, de fwa youn dèyè lòt, ke difikilte vini ansanm ak fasilite.", "Koran 94:5–6 (ak pwòp mo pa nou)", "Kilè yon bagay ki te difisil te fini pa pote yon bagay ki bon avè l?")),
 ('hope', 2): (
  ("Ubuntu (filosofía del sur de África)", "El arzobispo Desmond Tutu explicó el ubuntu con el dicho nguni umuntu ngumuntu ngabantu, que significa más o menos que llegamos a ser plenamente humanos a través de otras personas: nuestra humanidad está unida a la de los demás. Escribió que esta manera de ver ayudó a los sudafricanos a elegir el perdón y la reconciliación después del apartheid, y da a las personas la fuerza para seguir siendo humanas en medio del sufrimiento.", "Desmond Tutu, No Future Without Forgiveness (1999), con nuestras palabras", "¿Quién te ha ayudado a llegar a ser quien eres?"),
  ("Ubuntu (filozofi nan sid Afrik)", "Achevèk Desmond Tutu te eksplike ubuntu ak pwovèb nguni umuntu ngumuntu ngabantu, ki vle di apeprè ke nou vin moun nèt atravè lòt moun: imanite nou lye ak imanite lòt yo. Li te ekri ke fason sa a pou gade lavi te ede Sid-Afriken yo chwazi padon ak rekonsilyasyon apre apated, e li bay moun fòs pou yo rete moun menm nan soufrans.", "Desmond Tutu, No Future Without Forgiveness (1999), ak pwòp mo pa nou", "Kiyès ki te ede ou vin moun ou ye a?")),
 ('love', 0): (
  ("Cristianismo", "Pero ahora permanecen la fe, la esperanza y el amor, estos tres. El mayor de ellos es el amor.", "1 Corintios 13:13 (traducción nuestra del texto inglés de la World English Bible)", "¿Por qué podría decirse que el amor es mayor que la fe o la esperanza?"),
  ("Krisyanis", "Men kounye a lafwa, espwa ak lanmou rete, twa sa yo. Pi gran ladan yo se lanmou.", "1 Korentyen 13:13 (tradiksyon pa nou apati tèks angle World English Bible la)", "Poukisa yo ta ka di lanmou pi gran pase lafwa oswa espwa?")),
 ('love', 1): (
  ("Budismo", "El discurso del Buda sobre la bondad amorosa nos pide desear que todo ser vivo, cercano o lejano, débil o fuerte, visible o invisible, esté en paz, y querer a todos los seres como una madre protege a su único hijo.", "Karaṇīya Mettā Sutta (con nuestras palabras)", "Algunas personas practican desear el bien incluso a las personas difíciles. ¿Qué podría cambiar eso?"),
  ("Boudis", "Diskou Bouda a sou bonte ki chaje ak lanmou mande nou swete pou chak bagay vivan, pre oswa lwen, fèb oswa fò, nou wè oswa nou pa wè, viv an pè, e cheri tout kreyati tankou yon manman pwoteje sèl pitit li.", "Karaṇīya Mettā Sutta (ak pwòp mo pa nou)", "Gen moun ki pratike swete byen menm pou moun ki difisil. Kisa sa ta ka chanje?")),
 ('love', 2): (
  ("Taoísmo", "La excelencia más alta es como (la del) agua. La excelencia del agua se ve en que beneficia a todas las cosas y en que ocupa, sin esforzarse (por lo contrario), el lugar bajo que a todos los hombres les desagrada.", "Del Tao Te Ching, capítulo 8 (traducción nuestra del texto inglés de la traducción de Legge, 1891)", "El agua forma cañones siendo suave y constante. ¿Dónde podría la suavidad hacer más que la fuerza?"),
  ("Taoyis", "Pi wo ekselans lan tankou (pa) dlo. Ekselans dlo a parèt nan jan li fè tout bagay byen, e nan jan li okipe, san li pa goumen (pou lekontrè), plas ki ba a tout moun pa renmen.", "Soti nan Tao Te Ching, chapit 8 (tradiksyon pa nou apati tèks angle tradiksyon Legge la, 1891)", "Dlo fòme kanyon paske li dous e li pèsistan. Ki kote dousè ta ka fè plis pase fòs?")),
 ('love', 3): (
  ("Confucianismo", "Fan Ch'ih preguntó por la benevolencia. El Maestro dijo: «Es amar a todos los hombres».", "De las Analectas, libro XII, capítulo 22 (traducción nuestra del texto inglés de la traducción de Legge, 1861)", "Confucio dio una respuesta muy corta a una gran pregunta. ¿Cuál sería tu propia respuesta corta?"),
  ("Konfisyanis", "Fan Ch'ih te mande sou byenveyans. Mèt la te di: «Se renmen tout moun».", "Soti nan Analèk yo, liv XII, chapit 22 (tradiksyon pa nou apati tèks angle tradiksyon Legge la, 1861)", "Konfisyis te bay yon repons ki kout anpil pou yon gwo kesyon. Ki repons kout pa w ta ye?")),
 ('love', 4): (
  ("Humanismo científico", "En 1990, a instancias de Carl Sagan, la sonda Voyager 1 miró atrás desde unos 6000 millones de kilómetros y fotografió la Tierra como un punto más pequeño que un píxel. Sagan escribió que la imagen muestra nuestro deber de tratarnos unos a otros con más bondad y de cuidar el único planeta en el que vivimos.", "Carl Sagan, Pale Blue Dot (1994), con nuestras palabras", "Visto desde lo bastante lejos, toda frontera desaparece. ¿Qué querrías proteger?", "Visita el laboratorio del sistema solar"),
  ("Imanis syantifik", "An 1990, sou demann Carl Sagan, sonn Voyager 1 te gade dèyè depi anviwon 6 milya kilomèt lwen e li te foto Latè kòm yon pwen ki pi piti pase yon piksèl. Sagan te ekri ke foto a montre devwa nou genyen pou nou trete youn lòt ak plis bonte e pou nou pran swen sèl planèt kote nou rete a.", "Carl Sagan, Pale Blue Dot (1994), ak pwòp mo pa nou", "Lè ou gade depi ase lwen, tout fwontyè disparèt. Kisa ou ta vle pwoteje?", "Vizite laboratwa sistèm solè a")),
}
CLOSING = {'es': "Las páginas de ciencia están separadas de esta reflexión. Nada en ellas depende de ella, y nada de lo que hay aquí se ofrece como prueba científica.",
           'ht': "Paj syans yo separe ak refleksyon sa a. Anyen sou yo pa depann de li, e anyen isit la pa prezante kòm prèv syantifik."}

def item(t):
    o = {'tradition': t[0], 'text': t[1], 'ref': t[2], 'pause': t[3]}
    if len(t) > 4: o['linkText'] = t[4]
    return o

data = json.load(open(PATH))
for mv in data['movements']:
    es, ht = MV[mv['id']]; mv['i18n'] = {'es': {'title': es[0], 'intro': es[1]}, 'ht': {'title': ht[0], 'intro': ht[1]}}
    for i, ps in enumerate(mv['passages']):
        es, ht = P[(mv['id'], i)]
        assert bool(ps.get('link')) == (len(es) > 4) == (len(ht) > 4), (mv['id'], i)
        if ps['mode'] == 'quote': assert 'traducción nuestra' in es[2] and 'tradiksyon pa nou' in ht[2], ps['ref']
        else: assert 'nuestras palabras' in es[2] and 'pa nou' in ht[2], ps['ref']
        ps['i18n'] = {'es': item(es), 'ht': item(ht)}
assert len(P) == sum(len(m['passages']) for m in data['movements'])
data['closingI18n'] = CLOSING
json.dump(data, open(PATH, 'w'), ensure_ascii=False, indent=1)
print('reflection: translated', len(P), 'passages and', len(MV), 'movements')
