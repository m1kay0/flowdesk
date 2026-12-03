import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
export const en={sign:'Sign in',reset:'Reset password',create:'Create task',details:'Task details',email:'Email',password:'Password',title:'Title',description:'Description',assignee:'Assignee',due:'Due date',priority:'Priority',status:'Status',notice:'Prototype only. No data is submitted.',send:'Send reset link',save:'Save changes'};
export const ru:Record<keyof typeof en,string>={sign:'Вход',reset:'Восстановление пароля',create:'Создать задачу',details:'Карточка задачи',email:'Почта',password:'Пароль',title:'Название',description:'Описание',assignee:'Исполнитель',due:'Срок',priority:'Приоритет',status:'Статус',notice:'Прототип. Данные не отправляются.',send:'Отправить ссылку',save:'Сохранить'};
void i18n.use(initReactI18next).init({resources:{en:{translation:en},ru:{translation:ru}},lng:'en',fallbackLng:'en',interpolation:{escapeValue:false}});
