// A real photograph of each healing plant for its card (screens/herbs.js), cropped to 4 by 3: assets/herbs/<id>.webp, fetched when a card is first
// opened. Every one is free to use on its terms, read on its page on 28 Dec 2026: the name and the licence stand under the picture and must stay
// there. A picture that changes needs a new file name (phones keep the old one), and a line here that says whose it is.
// The Calabar bean has no free photograph, so it shows a printed plate. Curare's may not be used in anything that is sold.
export const LICENCE = {
  'by/2.0': 'CC BY 2.0', 'by/2.5': 'CC BY 2.5', 'by/4.0': 'CC BY 4.0', 'by-sa/2.0': 'CC BY-SA 2.0', 'by-sa/2.5': 'CC BY-SA 2.5', 'by-sa/3.0': 'CC BY-SA 3.0', 'by-sa/4.0': 'CC BY-SA 4.0',
  'by-nc-sa/4.0': 'CC BY-NC-SA 4.0', cc0: 'CC0', pd: 'Public domain' };
export const licenceUrl = l => l === 'cc0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : l === 'pd' ? 'https://creativecommons.org/public-domain/pdm/' : `https://creativecommons.org/licenses/${l}/`;
const AT = 'https://commons.wikimedia.org/wiki/File:';
// id: [what one sees, who made it, licence, its page]
export const PHOTO = {
  ginger: ['Pieces of the rhizome, sprouting', 'Josef Schlaghecken', 'by-sa/4.0', AT + 'Ingwer_bewurzelte_Rhizomst%C3%BCcke-1-Josef_Schlaghecken.jpg'],
  cranberry: ['The berries, low among their leaves', 'Muffet', 'by/2.0', AT + 'Growing_cranberries.jpg'],
  chestnut: ['The seed in its opened husk', 'Aktron', 'by-sa/2.5', AT + 'Praha,_Stod%C5%AFlky,_Velk%C3%A1_Ohrada,_o%C5%99echy_V.jpg'],
  clove: ['The flower buds on the tree, in Bali', 'tinofrey', 'pd', AT + 'Syzygium_aromaticum_on_tree.jpg'],
  peppermint: ['The leaves, in a field', 'Rillke', 'by-sa/3.0', AT + 'Field_of_Mentha_x_piperita_05.jpg'],
  stjohn: ['The flowers', 'Rasbak', 'by-sa/3.0', AT + 'Sint-janskruid_bloeiwijze_(Hypericum_perforatum).jpg'],
  birch: ['The bark', 'Sue Sweeney', 'by-sa/3.0', AT + 'European_birch_bark.jpg'],
  pineapple: ['The fruit on its plant, on Oahu', 'Eric Guinther', 'by-sa/3.0', AT + 'Pineapple_Oahu.jpg'],
  dragon: ['The red latex, running down the bark', 'natikka', 'by/2.5', AT + 'Sangre_de_Grado.jpg'],
  tea: ['The leaves, and one flower, in Kyoto', 'Qwert1234', 'pd', AT + 'Camellia_sinensis_Japan.JPG'],
  ispaghula: ['The plant, in the desert by Lake Mead', 'Jim Morefield', 'by-sa/2.0', AT + 'Desert_plantain,_Plantago_ovata_(15678950960).jpg'],
  goldenrain: ['The flowers', 'Ввласенко', 'by-sa/3.0', AT + 'Golden_rain_(Laburnum_anagyroides).jpg'],
  snowdrop: ['The common snowdrop, in March', 'Andreas Eichler', 'by-sa/4.0', AT + '2015.03.08.-06-Mannheim_Vogelstang--Kleines_Schneegloeckchen.jpg'],
  chilli: ['The fruits, in Kerala', 'Emőke Dénes', 'by-sa/4.0', AT + 'Capsicum_annuum_-_Kerala_1.jpg'],
  staranise: ['The fruits and their seeds, beside a scale', 'Brian Arthur', 'by-sa/3.0', AT + 'Illicium_verum_2006-10-17.jpg'],
  coffee: ['The fruits ripening, in Brazil', 'Fernando Rebelo', 'by-sa/3.0', AT + 'FruitColors.jpg'],
  corkwood: ['The leaves and young fruits, in Australia', 'John Moss', 'pd', AT + 'Duboisia_myoporoides_flower1.JPG'],
  calabar: ['The plant, its pod and its seeds: a plate of 1887, since no free photograph could be found', 'Köhler’s Medizinal-Pflanzen', 'pd', AT + 'Physostigma_venenosum_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-237.jpg'],
  jaborandi: ['A leaf, in a forest in Brazil', 'Fabiano Gumier Costa', 'pd', AT + 'Jaborandi.JPG'],
  senna: ['The leaves and flowers, in India', 'Lalithamba', 'by/2.0', AT + 'Senna_alexandrina_Mill.-Cassia_angustifolia_L._(Senna_Plant).jpg'],
  khella: ['The flower head, before the seeds', 'Jens Cederskjold', 'by-sa/2.0', AT + 'Ammi_visnaga_-_Toothpick-plant_-_Tandstikurt_(51157555303).jpg'],
  rauvolfia: ['The leaves and flowers, in India', 'Vinayaraj', 'by-sa/4.0', AT + 'Rauvolfia_serpentina_at_Blathur_2014.jpg'],
  crocus: ['The flowers, in Leiden', 'Marianne Cornelissen-Kuyt', 'by-sa/4.0', AT + 'Bloem-Herfststijlloos-01.jpg'],
  ephedra: ['The green stems, in Berlin', 'Krzysztof Ziarnek', 'by-sa/4.0', AT + 'Ephedra_sinica_kz01.jpg'],
  mayapple: ['The plant with its one flower', 'Velocicaptor', 'pd', AT + 'PoisonousMayApple099.jpg'],
  happytree: ['The young fruits, in Kunming', '阿橋 HQ', 'by-sa/2.0', AT + '%E5%96%9C%E6%A8%B9_Camptotheca_acuminata_-%E6%98%86%E6%98%8E%E4%B8%96%E5%8D%9A%E5%9C%92_Kunming_Expo_Garden,_China-_(9219875485).jpg'],
  clover: ['The flowers, in Saratov', 'ИринаЯ', 'cc0', AT + '%D0%94%D0%BE%D0%BD%D0%BD%D0%B8%D0%BA_%D0%B6%D1%91%D0%BB%D1%82%D1%8B%D0%B9_%D1%86%D0%B2%D0%B5%D1%82%D1%8B_07-06-2025.jpg'],
  coca: ['The leaves and red fruits', 'Mike Krüger', 'by/4.0', AT + 'Erythroxylum_coca_with_fruits_and_leafs_240222_1.jpg'],
  curare: ['A leaf, fallen', 'Mateo Hernandez Schmidt', 'by-nc-sa/4.0', 'https://www.inaturalist.org/taxa/557027-Chondrodendron-tomentosum'],
  belladonna: ['The flower and the young berry, in Surrey', 'Donald Macauley', 'by-sa/2.0', AT + 'Flickr_-_don_macauley_-_Deadly_Nightshade.jpg'],
  lemon: ['The fruit and its flower', 'Elf', 'by-sa/3.0', AT + 'Lemon_8FruitAndFlower_wb.jpg'],
  goatsrue: ['The flowers', 'Kurt Stueber, biolib.de', 'by-sa/3.0', AT + 'Galega_officinalis0.jpg'],
  yam: ['The tuber, like a tortoise’s shell', 'Krzysztof Ziarnek', 'by-sa/4.0', AT + 'Dioscorea_mexicana_kz1.jpg'],
  periwinkle: ['The flowers, in Brazil', 'Eurico Zimbres', 'by-sa/3.0', AT + 'Boa_noite.jpg'],
  yew: ['The bark, being cut for its medicine', 'National Cancer Institute', 'pd', AT + 'Yew_bark_Taxol_PD.jpg'],
  foxglove: ['A stand of them, in the hills of southern Germany', 'Bernd Haynold', 'by-sa/3.0', AT + 'Digitalis_purpurea_220605.jpg'],
  willow: ['An old tree beside the Isar', 'Burkhard Mücke', 'by-sa/4.0', AT + 'Salix_alba_an_der_Isar.jpg'],
  wormwood: ['The plant, in July', 'botalex', 'by/4.0', AT + 'Artemisia_annua_(iNaturalist_698217596).jpg'],
  cinchona: ['The flowers, in Colombia', 'Dick Culbert', 'by/2.0', AT + 'Cinchona_pubescens,_flower_of_the_Quinine_Tree._(9406920760).jpg'],
  poppy: ['The seed head, cut, with its milk', 'KGM007', 'pd', AT + 'Opium_pod_cut_to_demonstrate_fluid_extraction1.jpg'],
};
