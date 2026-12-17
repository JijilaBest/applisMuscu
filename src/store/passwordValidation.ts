export function passwordConfirmationError(password:string,confirmation:string):string|null{
 if(password.length<12)return 'Le mot de passe doit contenir au moins 12 caractères.';
 if(password!==confirmation)return 'Les mots de passe ne correspondent pas.';
 return null;
}
